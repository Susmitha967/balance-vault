import React, { useState, useEffect } from 'react';
import {
  ArrowLeftRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Lock,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { Card } from '../components/Card.js';
import { Button } from '../components/Button.js';
import { Badge } from '../components/Badge.js';
import { api, formatCurrency, truncateHash } from '../services/api.js';
import { Account, Transaction } from '../types/index.js';

export const TransferPage: React.FC = () => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [sourceAccountId, setSourceAccountId] = useState('');
  const [destinationAccountNumber, setDestinationAccountNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedTxn, setCompletedTxn] = useState<Transaction | null>(null);

  // Generate unique idempotency key for this session/form
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => {
    return 'idemp-' + Math.random().toString(36).substring(2, 15) + '-' + Date.now();
  });

  const fetchAccounts = async () => {
    try {
      const res = await api.get('/api/accounts');
      if (res.data?.success) {
        const activeAccounts = res.data.data.filter((a: Account) => a.status === 'ACTIVE');
        setAccounts(activeAccounts);
        if (activeAccounts.length > 0 && !sourceAccountId) {
          setSourceAccountId(activeAccounts[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const selectedSourceAccount = accounts.find((a) => a.id === sourceAccountId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid positive transfer amount.');
      setIsLoading(false);
      return;
    }

    if (selectedSourceAccount) {
      const balanceNum = Number(selectedSourceAccount.balanceCents) / 100;
      if (numericAmount > balanceNum) {
        setError(`Insufficient funds. Your available balance is $${balanceNum.toFixed(2)}.`);
        setIsLoading(false);
        return;
      }
    }

    try {
      const res = await api.post(
        '/api/transfers/transfer',
        {
          sourceAccountId,
          destinationAccountNumber: destinationAccountNumber.trim(),
          amount: numericAmount,
          description: description || 'BalanceVault Transfer',
        },
        {
          headers: {
            'Idempotency-Key': idempotencyKey,
          },
        }
      );

      if (res.data?.success) {
        setCompletedTxn(res.data.data.transaction);
        await fetchAccounts();
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Transfer failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setCompletedTxn(null);
    setAmount('');
    setDescription('');
    setDestinationAccountNumber('');
    setIdempotencyKey('idemp-' + Math.random().toString(36).substring(2, 15) + '-' + Date.now());
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-100 flex items-center space-x-2.5">
          <ArrowLeftRight className="w-6 h-6 text-emerald-400" />
          <span>Controlled Money Movement</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1 font-mono">
          Atomic database transactions • Double-entry balanced journal • SHA-256 hash chaining
        </p>
      </div>

      {completedTxn ? (
        /* Transfer Receipt with Cryptographic Stamp */
        <Card className="border-emerald-500/40 shadow-xl shadow-emerald-500/5">
          <div className="text-center pb-6 border-b border-slate-800">
            <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/30 rounded-full flex items-center justify-center text-emerald-400 mx-auto mb-3">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-slate-100">Transaction Proven & Committed</h2>
            <p className="text-xs text-slate-400 font-mono mt-1">Reference: {completedTxn.reference}</p>
          </div>

          <div className="py-6 space-y-4 text-xs font-mono">
            <div className="flex justify-between py-2 border-b border-slate-800/60">
              <span className="text-slate-400">Committed Amount:</span>
              <span className="text-emerald-400 font-bold text-sm">
                {formatCurrency(completedTxn.amountCents)}
              </span>
            </div>

            <div className="flex justify-between py-2 border-b border-slate-800/60">
              <span className="text-slate-400">Status:</span>
              <Badge status={completedTxn.status} size="sm" />
            </div>

            <div className="flex justify-between py-2 border-b border-slate-800/60">
              <span className="text-slate-400">Idempotency Key:</span>
              <span className="text-slate-300 truncate max-w-[250px]">{idempotencyKey}</span>
            </div>

            <div className="flex justify-between py-2 border-b border-slate-800/60">
              <span className="text-slate-400">Commit Timestamp:</span>
              <span className="text-slate-300">{new Date(completedTxn.createdAt).toLocaleString()}</span>
            </div>

            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-[11px] text-slate-300 flex items-start space-x-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-emerald-300">Cryptographic Proof: </span>
                <span>
                  Both DEBIT and CREDIT journal entries have been immutably hashed and chained into the BalanceVault audit ledger.
                </span>
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end space-x-3">
            <Button onClick={handleReset} leftIcon={<RotateCcw className="w-4 h-4" />}>
              Initiate Another Transfer
            </Button>
          </div>
        </Card>
      ) : (
        /* Transfer Form */
        <Card title="Transfer Funds" subtitle="Move money securely between active accounts">
          {error && (
            <div className="mb-6 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Source Account */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Debit Account (From)</label>
              <select
                value={sourceAccountId}
                onChange={(e) => setSourceAccountId(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.accountType} ({a.accountNumber}) — Available: {formatCurrency(a.balanceCents)}
                  </option>
                ))}
              </select>
            </div>

            {/* Destination Account */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Credit Account Number (To)
              </label>
              <input
                type="text"
                value={destinationAccountNumber}
                onChange={(e) => setDestinationAccountNumber(e.target.value)}
                placeholder="e.g. BV-10002002"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 font-mono placeholder-slate-400 focus:outline-none focus:border-emerald-500"
              />
              <p className="text-[11px] text-slate-400 mt-1 font-mono">
                Tip: Transfer to Bob Martinez (BV-10002002) or Alice Walker (BV-10001001)
              </p>
            </div>

            {/* Amount */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Amount (USD)</label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-slate-400 font-mono text-sm">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="1000000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-7 pr-3 py-2 text-sm text-slate-100 font-mono placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Memo / Description (Optional)</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Invoice #482 payment"
                maxLength={255}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Idempotency Footer */}
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-[11px] text-slate-400 font-mono flex items-center justify-between">
              <span className="flex items-center space-x-1.5">
                <Lock className="w-3.5 h-3.5 text-indigo-400" />
                <span>Idempotency Key:</span>
              </span>
              <span className="text-slate-300 truncate max-w-[200px]">{idempotencyKey}</span>
            </div>

            <Button type="submit" className="w-full" isLoading={isLoading} rightIcon={<ArrowRight className="w-4 h-4" />}>
              Execute Atomic Transfer
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
};


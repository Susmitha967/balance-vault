import React, { useState, useEffect } from 'react';
import { Wallet, Plus, ShieldCheck, ArrowRight, Check, Copy } from 'lucide-react';
import { Card } from '../components/Card.js';
import { Button } from '../components/Button.js';
import { Badge } from '../components/Badge.js';
import { api, formatCurrency, truncateHash } from '../services/api.js';
import { Account } from '../types/index.js';

export const AccountsPage: React.FC = () => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newAccountType, setNewAccountType] = useState<'CHECKING' | 'SAVINGS' | 'VAULT'>('SAVINGS');
  const [createLoading, setCreateLoading] = useState(false);
  const [copiedAcc, setCopiedAcc] = useState<string | null>(null);

  const fetchAccounts = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/api/accounts');
      if (res.data?.success) {
        setAccounts(res.data.data);
        if (res.data.data.length > 0 && !selectedAccount) {
          fetchAccountDetails(res.data.data[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAccountDetails = async (id: string) => {
    try {
      const res = await api.get(`/api/accounts/${id}`);
      if (res.data?.success) {
        setSelectedAccount(res.data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);
    try {
      const res = await api.post('/api/accounts/create', { accountType: newAccountType });
      if (res.data?.success) {
        await fetchAccounts();
        setIsCreateOpen(false);
      }
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to open account.');
    } finally {
      setCreateLoading(false);
    }
  };

  const copyToClipboard = (accNum: string) => {
    navigator.clipboard.writeText(accNum);
    setCopiedAcc(accNum);
    setTimeout(() => setCopiedAcc(null), 2000);
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Account Management</h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage your Checking, Savings, and Vault holdings with individual ledger journals
          </p>
        </div>

        <Button
          onClick={() => setIsCreateOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Open New Account
        </Button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Account Cards List */}
        <div className="space-y-4">
          <h2 className="text-xs font-semibold uppercase font-mono text-slate-400">Available Accounts</h2>
          {accounts.map((acc) => {
            const isSelected = selectedAccount?.id === acc.id;
            return (
              <div
                key={acc.id}
                onClick={() => fetchAccountDetails(acc.id)}
                className={`cursor-pointer rounded-xl p-5 border transition-all ${
                  isSelected
                    ? 'bg-slate-900 border-emerald-500/50 shadow-lg shadow-emerald-500/5'
                    : 'bg-slate-900/60 hover:bg-slate-900 border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-100 font-mono text-sm">{acc.accountType}</span>
                      <Badge status={acc.status} size="sm" />
                    </div>
                    <div className="mt-1 flex items-center space-x-1.5 text-xs text-slate-400 font-mono">
                      <span>{acc.accountNumber}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          copyToClipboard(acc.accountNumber);
                        }}
                        className="p-0.5 hover:text-slate-200"
                      >
                        {copiedAcc === acc.accountNumber ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-lg font-bold text-slate-100 font-mono">
                      {formatCurrency(acc.balanceCents)}
                    </div>
                    <div className="text-[11px] text-slate-400">{acc.currency}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Account Details & Ledger Journal */}
        <div className="lg:col-span-2">
          {selectedAccount ? (
            <Card
              title={`${selectedAccount.accountType} Ledger Details`}
              subtitle={`Account #${selectedAccount.accountNumber} • Created ${new Date(selectedAccount.createdAt).toLocaleDateString()}`}
              action={<Badge status={selectedAccount.status} />}
            >
              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between mb-6">
                <div>
                  <div className="text-xs text-slate-400">Current Balance</div>
                  <div className="text-2xl font-bold font-mono text-slate-100">
                    {formatCurrency(selectedAccount.balanceCents)} {selectedAccount.currency}
                  </div>
                </div>
                <div className="flex items-center space-x-1 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20 font-mono">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Ledger-Proved</span>
                </div>
              </div>

              <h3 className="text-sm font-bold text-slate-200 mb-3 font-mono">Recent Account Ledger Journal</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-mono">
                      <th className="pb-2">Seq #</th>
                      <th className="pb-2">Type</th>
                      <th className="pb-2">Amount</th>
                      <th className="pb-2">Balance After</th>
                      <th className="pb-2">Entry Hash</th>
                      <th className="pb-2 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {selectedAccount.ledgerEntries?.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-4 text-center text-slate-400">
                          No ledger activity recorded for this account.
                        </td>
                      </tr>
                    ) : (
                      selectedAccount.ledgerEntries?.map((entry) => (
                        <tr key={entry.id} className="hover:bg-slate-850/40">
                          <td className="py-2.5 text-slate-400">#{entry.sequenceNumber}</td>
                          <td className="py-2.5">
                            <Badge status={entry.entryType} size="sm" />
                          </td>
                          <td className={`py-2.5 font-semibold ${entry.entryType === 'CREDIT' ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {entry.entryType === 'CREDIT' ? '+' : '-'}{formatCurrency(entry.amountCents)}
                          </td>
                          <td className="py-2.5 text-slate-300">{formatCurrency(entry.balanceAfterCents)}</td>
                          <td className="py-2.5 text-slate-400" title={entry.entryHash}>
                            {truncateHash(entry.entryHash, 6, 6)}
                          </td>
                          <td className="py-2.5 text-slate-400 text-right">
                            {new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
            <Card className="text-center py-12 text-slate-400">
              Select an account to view its ledger history.
            </Card>
          )}
        </div>
      </div>

      {/* Open New Account Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100">Open Additional Account</h3>
            <p className="text-xs text-slate-400 mt-1">
              Create a new sub-account with a separate ledger and account number.
            </p>

            <form onSubmit={handleCreateAccount} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Account Type</label>
                <select
                  value={newAccountType}
                  onChange={(e) => setNewAccountType(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                >
                  <option value="SAVINGS">SAVINGS — Interest bearing savings vault</option>
                  <option value="VAULT">VAULT — Cold storage reserve account</option>
                  <option value="CHECKING">CHECKING — Daily operations account</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
                <Button variant="ghost" type="button" onClick={() => setIsCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={createLoading}>
                  Open Account
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};


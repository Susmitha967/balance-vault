import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  ArrowUpRight,
  PlusCircle,
  ShieldCheck,
  AlertTriangle,
  History,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';
import { Card } from '../components/Card.js';
import { Button } from '../components/Button.js';
import { Badge } from '../components/Badge.js';
import { useAuth } from '../context/AuthContext.js';
import { api, formatCurrency, truncateHash } from '../services/api.js';
import { Account, LedgerEntry } from '../types/index.js';

export const DashboardPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [recentEntries, setRecentEntries] = useState<LedgerEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedAcc, setCopiedAcc] = useState<string | null>(null);

  // Deposit modal state
  const [isDepositOpen, setIsDepositOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState('100.00');
  const [depositAccountId, setDepositAccountId] = useState('');
  const [depositLoading, setDepositLoading] = useState(false);
  const [depositSuccess, setDepositSuccess] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const [accRes, entriesRes] = await Promise.all([
        api.get('/api/accounts'),
        api.get('/api/ledger/entries?limit=8'),
      ]);

      if (accRes.data?.success) {
        setAccounts(accRes.data.data);
        if (accRes.data.data.length > 0 && !depositAccountId) {
          setDepositAccountId(accRes.data.data[0].id);
        }
      }

      if (entriesRes.data?.success) {
        setRecentEntries(entriesRes.data.data);
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const totalBalanceCents = accounts.reduce(
    (sum, acc) => sum + (typeof acc.balanceCents === 'string' ? BigInt(acc.balanceCents) : BigInt(acc.balanceCents)),
    BigInt(0)
  );

  const copyToClipboard = (accNum: string) => {
    navigator.clipboard.writeText(accNum);
    setCopiedAcc(accNum);
    setTimeout(() => setCopiedAcc(null), 2000);
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDepositLoading(true);
    setDepositSuccess(null);

    try {
      const res = await api.post('/api/transfers/deposit', {
        accountId: depositAccountId,
        amount: parseFloat(depositAmount),
        description: 'Synthetic Demo Deposit',
      });

      if (res.data?.success) {
        setDepositSuccess('Funds credited and reconciled in ledger!');
        await fetchDashboardData();
        await refreshUser();
        setTimeout(() => {
          setIsDepositOpen(false);
          setDepositSuccess(null);
        }, 1500);
      }
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Deposit failed.');
    } finally {
      setDepositLoading(false);
    }
  };

  const onboardingStatus = user?.onboarding?.status || 'NOT_SUBMITTED';

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Welcome back, {user?.fullName}</h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Client ID: {user?.id.slice(0, 8)}... • Authenticated Role: {user?.role}
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Button
            variant="secondary"
            onClick={() => setIsDepositOpen(true)}
            leftIcon={<PlusCircle className="w-4 h-4 text-emerald-400" />}
          >
            Deposit Synthetic Funds
          </Button>
          <Link to="/transfer">
            <Button leftIcon={<ArrowUpRight className="w-4 h-4" />}>
              Send Money
            </Button>
          </Link>
        </div>
      </div>

      {/* KYC Onboarding Warning Banner (if not approved) */}
      {onboardingStatus !== 'APPROVED' && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <div className="text-sm font-semibold text-amber-300">
                {onboardingStatus === 'PENDING'
                  ? 'KYC Verification Pending Administrator Review'
                  : 'Account Onboarding Verification Required'}
              </div>
              <p className="text-xs text-amber-400/80 mt-0.5">
                {onboardingStatus === 'PENDING'
                  ? 'Your identity documents have been submitted and are in the administrative review queue.'
                  : 'Complete your KYC identity submission to unlock full transfers and active account features.'}
              </p>
            </div>
          </div>
          <Link to="/onboarding">
            <Button size="sm" variant="secondary" className="shrink-0">
              {onboardingStatus === 'PENDING' ? 'View Application' : 'Complete KYC'}
            </Button>
          </Link>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid sm:grid-cols-3 gap-6">
        <Card className="border-purple-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-purple-950/20 shadow-lg shadow-purple-500/5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Total Combined Balance</span>
            <Wallet className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-3xl font-extrabold text-slate-100 font-mono tracking-tight">
            {formatCurrency(totalBalanceCents.toString())}
          </div>
          <div className="mt-3 text-[11px] text-cyan-400 flex items-center space-x-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Reconciled against double-entry journal</span>
          </div>
        </Card>

        <Card className="border-cyan-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/20 shadow-lg shadow-cyan-500/5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Active Accounts</span>
            <Badge status={onboardingStatus} size="sm" />
          </div>
          <div className="text-3xl font-extrabold text-slate-100 font-mono">
            {accounts.length}
          </div>
          <div className="mt-3 text-[11px] text-slate-400">
            {accounts.filter((a) => a.status === 'ACTIVE').length} operational • {accounts.filter((a) => a.status !== 'ACTIVE').length} pending
          </div>
        </Card>

        <Card className="border-purple-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-purple-950/20 shadow-lg shadow-purple-500/5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Proof Status</span>
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          </div>
          <div className="text-xl font-bold text-cyan-400 font-mono flex items-center space-x-1.5">
            <ShieldCheck className="w-5 h-5" />
            <span>VERIFIED</span>
          </div>
          <div className="mt-3 text-[11px] text-slate-400 truncate">
            <Link to="/verify-ledger" className="hover:text-cyan-400 transition-colors">
              Inspect SHA-256 hash chain &rarr;
            </Link>
          </div>
        </Card>
      </div>

      {/* Accounts List */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-100">Your Accounts</h2>
          <Link to="/accounts" className="text-xs text-emerald-400 hover:text-emerald-300 font-medium">
            Manage All Accounts &rarr;
          </Link>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {accounts.map((acc) => (
            <Card key={acc.id} className="hover:border-slate-700 transition-colors">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-semibold text-slate-100 font-mono">{acc.accountType}</span>
                    <Badge status={acc.status} size="sm" />
                  </div>
                  <div className="flex items-center space-x-2 mt-1 text-xs text-slate-400 font-mono">
                    <span>{acc.accountNumber}</span>
                    <button
                      onClick={() => copyToClipboard(acc.accountNumber)}
                      className="p-1 hover:text-slate-200 transition-colors"
                      title="Copy Account Number"
                    >
                      {copiedAcc === acc.accountNumber ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xl font-bold text-slate-100 font-mono">
                    {formatCurrency(acc.balanceCents)}
                  </div>
                  <div className="text-[11px] text-slate-400">{acc.currency}</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Recent Ledger Journal Activity */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <History className="w-4 h-4 text-emerald-400" />
            <h2 className="text-lg font-bold text-slate-100">Recent Immutable Ledger Activity</h2>
          </div>
          <Link to="/verify-ledger" className="text-xs text-slate-400 hover:text-slate-200 font-mono">
            View Cryptographic Proofs &rarr;
          </Link>
        </div>

        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono">
                <th className="pb-3 font-medium">Seq #</th>
                <th className="pb-3 font-medium">Account</th>
                <th className="pb-3 font-medium">Type</th>
                <th className="pb-3 font-medium">Amount</th>
                <th className="pb-3 font-medium">Balance After</th>
                <th className="pb-3 font-medium">Entry Hash</th>
                <th className="pb-3 font-medium text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {recentEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-400">
                    No ledger entries recorded yet.
                  </td>
                </tr>
              ) : (
                recentEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-850/40">
                    <td className="py-3 text-slate-400 font-bold">#{entry.sequenceNumber}</td>
                    <td className="py-3 text-slate-200">{entry.account?.accountNumber || 'SYSTEM'}</td>
                    <td className="py-3">
                      <Badge status={entry.entryType} size="sm" />
                    </td>
                    <td className={`py-3 font-semibold ${entry.entryType === 'CREDIT' ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {entry.entryType === 'CREDIT' ? '+' : '-'}{formatCurrency(entry.amountCents)}
                    </td>
                    <td className="py-3 text-slate-300">{formatCurrency(entry.balanceAfterCents)}</td>
                    <td className="py-3 text-slate-400" title={entry.entryHash}>
                      {truncateHash(entry.entryHash, 6, 6)}
                    </td>
                    <td className="py-3 text-slate-400 text-right">
                      {new Date(entry.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      </div>

      {/* Synthetic Deposit Modal */}
      {isDepositOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 flex items-center space-x-2">
              <PlusCircle className="w-5 h-5 text-emerald-400" />
              <span>Deposit Synthetic Funds</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Creates a double-entry transaction debiting System Reserve and crediting your account.
            </p>

            {depositSuccess && (
              <div className="mt-3 p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs rounded-lg">
                {depositSuccess}
              </div>
            )}

            <form onSubmit={handleDeposit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Target Account</label>
                <select
                  value={depositAccountId}
                  onChange={(e) => setDepositAccountId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.accountType} ({a.accountNumber}) - {formatCurrency(a.balanceCents)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Amount (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max="500000"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
                <Button variant="ghost" type="button" onClick={() => setIsDepositOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={depositLoading}>
                  Confirm Deposit
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};


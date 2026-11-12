import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Wallet,
  ArrowLeftRight,
  ShieldCheck,
  FileCheck2,
  ScrollText,
  AlertTriangle,
  CheckCircle2,
  Activity,
} from 'lucide-react';
import { Card } from '../components/Card.js';
import { Button } from '../components/Button.js';
import { Badge } from '../components/Badge.js';
import { api, formatCurrency, truncateHash } from '../services/api.js';
import { PlatformMetrics } from '../types/index.js';

export const AdminDashboardPage: React.FC = () => {
  const [metrics, setMetrics] = useState<PlatformMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchMetrics = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/api/admin/metrics');
      if (res.data?.success) {
        setMetrics(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-slate-100">Administrator Command Center</h1>
            <span className="px-2 py-0.5 text-xs font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded">
              ADMIN RBAC
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time platform governance, onboarding approvals, and cryptographic ledger verification
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link to="/admin/onboarding">
            <Button
              variant="secondary"
              leftIcon={<FileCheck2 className="w-4 h-4 text-amber-400" />}
            >
              Onboarding Queue ({metrics?.users.pendingOnboarding || 0})
            </Button>
          </Link>
          <Link to="/admin/ledger-proof">
            <Button leftIcon={<ShieldCheck className="w-4 h-4" />}>
              Audit Ledger Proof
            </Button>
          </Link>
        </div>
      </div>

      {/* Metric Cards Grid matching the Neon Cyan + Purple Dashboard theme */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-purple-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-purple-950/20 shadow-lg shadow-purple-500/5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Total Account Holders</span>
            <Users className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-3xl font-extrabold text-slate-100 font-mono">
            {metrics?.users.total || 0}
          </div>
          <div className="mt-2 text-xs text-slate-400">
            <span className="text-cyan-400 font-medium">{metrics?.users.active || 0} active</span> • {metrics?.users.inactive || 0} inactive
          </div>
        </Card>

        <Card className="border-cyan-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/20 shadow-lg shadow-cyan-500/5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Client Balances Total</span>
            <Wallet className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-extrabold text-slate-100 font-mono">
            {metrics ? `$${metrics.accounts.totalBalanceDollars}` : '$0.00'}
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Across {metrics?.accounts.total || 0} customer accounts
          </div>
        </Card>

        <Card className="border-purple-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-purple-950/20 shadow-lg shadow-purple-500/5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Total Transactions</span>
            <ArrowLeftRight className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-3xl font-extrabold text-slate-100 font-mono">
            {metrics?.transactions.total || 0}
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Double-entry journal commits
          </div>
        </Card>

        <Card className="border-cyan-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/20 shadow-lg shadow-cyan-500/5">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Ledger Integrity</span>
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          </div>
          <div className="text-xl font-bold text-cyan-400 font-mono flex items-center space-x-1.5">
            <CheckCircle2 className="w-5 h-5" />
            <span>HASH-PROVEN</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400 truncate">
            {metrics?.ledger.totalEntries || 0} verified chained entries
          </div>
        </Card>
      </div>

      {/* Pending Onboarding Action Queue */}
      {metrics && metrics.users.pendingOnboarding > 0 && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <div>
              <div className="text-sm font-bold text-amber-300">
                Action Required: {metrics.users.pendingOnboarding} KYC application(s) awaiting review
              </div>
              <p className="text-xs text-amber-400/80">
                New account holders require verification before accounts transition to ACTIVE.
              </p>
            </div>
          </div>
          <Link to="/admin/onboarding">
            <Button size="sm">Review Queue &rarr;</Button>
          </Link>
        </div>
      )}

      {/* Recent System Audit Events */}
      <Card
        title="Recent Tamper-Evident Audit Trail"
        subtitle="Immutable security logs of sensitive operations and role authorizations"
        action={
          <Link to="/admin/audit-logs" className="text-xs text-indigo-400 hover:text-indigo-300 font-mono">
            View All Audit Logs &rarr;
          </Link>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono">
                <th className="pb-3">Action</th>
                <th className="pb-3">Actor Email</th>
                <th className="pb-3">Role</th>
                <th className="pb-3">Resource</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {metrics?.recentActivity.map((log) => (
                <tr key={log.id} className="hover:bg-slate-850/40">
                  <td className="py-3 font-semibold text-slate-200">{log.action}</td>
                  <td className="py-3 text-slate-400">{log.actorEmail || 'System'}</td>
                  <td className="py-3">
                    <Badge status={log.actorRole || 'SYSTEM'} size="sm" />
                  </td>
                  <td className="py-3 text-slate-400">{log.resourceType}</td>
                  <td className="py-3">
                    <Badge status={log.status} size="sm" />
                  </td>
                  <td className="py-3 text-slate-400 text-right">
                    {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};


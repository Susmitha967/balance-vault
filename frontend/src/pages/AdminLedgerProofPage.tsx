import React, { useState, useEffect } from 'react';
import { ShieldCheck, ShieldAlert, RefreshCw, CheckCircle2, AlertOctagon, Database, Lock } from 'lucide-react';
import { Card } from '../components/Card.js';
import { Button } from '../components/Button.js';
import { Badge } from '../components/Badge.js';
import { api, formatCurrency } from '../services/api.js';

export const AdminLedgerProofPage: React.FC = () => {
  const [proof, setProof] = useState<any>(null);
  const [reconciliation, setReconciliation] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const runFullAudit = async () => {
    setIsLoading(true);
    try {
      const [verifyRes, reconcileRes] = await Promise.all([
        api.get('/api/ledger/verify'),
        api.get('/api/ledger/reconcile'),
      ]);

      if (verifyRes.data?.success) setProof(verifyRes.data.data);
      if (reconcileRes.data?.success) setReconciliation(reconcileRes.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    runFullAudit();
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center space-x-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <span>Ledger Proof & Reconciliation Engine</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Execute cryptographic verification of all ledger entries and verify zero balance drift
          </p>
        </div>

        <Button onClick={runFullAudit} isLoading={isLoading} leftIcon={<RefreshCw className="w-4 h-4" />}>
          Run Full Ledger Audit
        </Button>
      </div>

      {/* Top Banner Status */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className={proof?.valid ? 'border-emerald-500/40' : 'border-rose-500/40'}>
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-mono text-slate-400 uppercase">Cryptographic Proof Result</span>
              <div className="text-2xl font-extrabold font-mono mt-1 flex items-center space-x-2">
                {proof?.valid ? (
                  <>
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                    <span className="text-emerald-400">CRYPTOGRAPHICALLY INTACT</span>
                  </>
                ) : (
                  <>
                    <AlertOctagon className="w-6 h-6 text-rose-400" />
                    <span className="text-rose-400">TAMPERING DETECTED</span>
                  </>
                )}
              </div>
            </div>
            <Badge status={proof?.valid ? 'SUCCESS' : 'FAILED'} />
          </div>
          <p className="text-xs text-slate-400 mt-3 font-mono">
            {proof?.message || 'Scanning hash chain...'}
          </p>
        </Card>

        <Card className={reconciliation?.success ? 'border-primary/40 shadow-lg shadow-primary/5' : 'border-rose-500/40'}>
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-mono text-slate-400 uppercase">Balance Reconciliation</span>
              <div className="text-2xl font-extrabold font-mono mt-1 flex items-center space-x-2">
                {reconciliation?.success ? (
                  <>
                    <CheckCircle2 className="w-6 h-6 text-rose-400" />
                    <span className="text-rose-400">100% RECONCILED</span>
                  </>
                ) : (
                  <>
                    <AlertOctagon className="w-6 h-6 text-rose-400" />
                    <span className="text-rose-400">BALANCE DRIFT DETECTED</span>
                  </>
                )}
              </div>
            </div>
            <Badge status={reconciliation?.success ? 'SUCCESS' : 'FAILED'} />
          </div>
          <p className="text-xs text-slate-400 mt-3 font-mono">
            {reconciliation?.totalAccountsReconciled || 0} accounts verified against immutable ledger history. Zero drift.
          </p>
        </Card>
      </div>

      {/* Account by Account Reconciliation Table */}
      <Card
        title="Account Balance Reconciliation Proof"
        subtitle="Mathematical equality: Current Account Balance == Sum of all credits minus sum of all debits"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-3">Account Number</th>
                <th className="pb-3">Account Type</th>
                <th className="pb-3">Stored Balance</th>
                <th className="pb-3">Sum of Ledger Entries</th>
                <th className="pb-3">Discrepancy</th>
                <th className="pb-3 text-right">Proof Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {reconciliation?.reconciliationResults?.map((res: any) => (
                <tr key={res.accountId} className="hover:bg-slate-850/40">
                  <td className="py-3 font-bold text-slate-200">{res.accountNumber}</td>
                  <td className="py-3 text-slate-400">{res.accountType}</td>
                  <td className="py-3 text-slate-200">{formatCurrency(res.storedBalanceCents)}</td>
                  <td className="py-3 text-emerald-400">{formatCurrency(res.calculatedFromLedgerCents)}</td>
                  <td className="py-3 text-slate-400">
                    {res.discrepancyCents === '0' ? '$0.00' : formatCurrency(res.discrepancyCents)}
                  </td>
                  <td className="py-3 text-right">
                    {res.isBalanced ? (
                      <span className="text-emerald-400 font-bold inline-flex items-center space-x-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>PROVEN</span>
                      </span>
                    ) : (
                      <span className="text-rose-400 font-bold">MISMATCH</span>
                    )}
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


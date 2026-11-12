import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  ArrowRight,
  Database,
  History,
  CheckCircle2,
  FileCheck2,
  Sparkles,
} from 'lucide-react';
import { Button } from '../components/Button.js';
import { Card } from '../components/Card.js';
import { api } from '../services/api.js';

export const HomePage: React.FC = () => {
  const [proof, setProof] = useState<{ valid: boolean; totalEntries: number; latestHash?: string } | null>(null);

  useEffect(() => {
    api.get('/api/ledger/verify')
      .then((res) => {
        if (res.data?.success) setProof(res.data.data);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative pt-12 pb-8 sm:pt-20 sm:pb-12 text-center max-w-4xl mx-auto px-4">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono font-medium mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Snovasys Fresher Hiring Challenge 2026</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-100 tracking-tight leading-tight">
          Money Movement with a <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#A855F7] via-[#818cf8] to-[#00D2FF]">
            Ledger You Can Prove
          </span>
        </h1>

        <p className="mt-6 text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed">
          BalanceVault eliminates balance drift and fraudulent mutations through an immutable,
          double-entry journal cryptographically verified using SHA-256 hash chains.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link to="/login">
            <Button size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Access Vault Demo
            </Button>
          </Link>
          <Link to="/verify-ledger">
            <Button size="lg" variant="secondary" leftIcon={<ShieldCheck className="w-4 h-4 text-emerald-400" />}>
              Verify Cryptographic Proof
            </Button>
          </Link>
        </div>

        {/* Live Cryptographic Proof Card */}
        {proof && (
          <div className="mt-10 max-w-xl mx-auto bg-slate-900/90 border border-emerald-500/30 rounded-xl p-4 text-left shadow-xl shadow-emerald-500/5">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-mono font-semibold text-emerald-400 uppercase">Live Proof Engine</span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">{proof.totalEntries} Journal Entries</span>
            </div>
            <div className="mt-2 text-xs font-mono text-slate-300 truncate">
              Head Hash: <span className="text-emerald-300">{proof.latestHash || 'Genesis'}</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-400 flex items-center space-x-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 inline" />
              <span>Zero balance drift. Mathematically reconciled.</span>
            </div>
          </div>
        )}
      </section>

      {/* Core Architectural Pillars */}
      <section className="max-w-6xl mx-auto px-4 grid md:grid-cols-3 gap-6">
        <Card className="hover:border-slate-700 transition-colors">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4">
            <Database className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-100">Double-Entry Accounting</h3>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Every transaction generates balanced DEBIT and CREDIT journal entries stored in integer minor units (cents), eliminating floating-point errors.
          </p>
        </Card>

        <Card className="hover:border-slate-700 transition-colors">
          <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-100">Cryptographic Hash Chains</h3>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Each ledger entry is cryptographically linked to the previous entry via SHA-256 hash digests. Direct database manipulation is instantly detected.
          </p>
        </Card>

        <Card className="hover:border-slate-700 transition-colors">
          <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-4">
            <History className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-100">Tamper-Evident Audit Trail</h3>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Centralized append-only audit logging recording every login, money movement, account status change, and administrative review.
          </p>
        </Card>
      </section>

      {/* Demo Credentials Quick-Reference */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-100 flex items-center space-x-2">
            <Lock className="w-5 h-5 text-emerald-400" />
            <span>Synthetic Evaluation Credentials</span>
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Pre-configured accounts for testing role separation, onboarding approvals, and money movement:
          </p>

          <div className="grid sm:grid-cols-2 gap-4 mt-6">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase font-mono text-indigo-400">System Administrator</span>
                <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded border border-indigo-500/20">ADMIN Role</span>
              </div>
              <div className="mt-2 font-mono text-xs text-slate-300">admin@balancevault.internal</div>
              <div className="font-mono text-xs text-slate-400">Password: <span className="text-slate-200">AdminPass1234!</span></div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase font-mono text-emerald-400">Alice Walker (Active)</span>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">Approved KYC</span>
              </div>
              <div className="mt-2 font-mono text-xs text-slate-300">alice@example.com</div>
              <div className="font-mono text-xs text-slate-400">Password: <span className="text-slate-200">UserPass1234!</span></div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase font-mono text-emerald-400">Bob Martinez (Active)</span>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20">Approved KYC</span>
              </div>
              <div className="mt-2 font-mono text-xs text-slate-300">bob@example.com</div>
              <div className="font-mono text-xs text-slate-400">Password: <span className="text-slate-200">UserPass1234!</span></div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase font-mono text-amber-400">Charlie Davis (Pending)</span>
                <span className="text-[10px] bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded border border-amber-500/20">Pending Admin Review</span>
              </div>
              <div className="mt-2 font-mono text-xs text-slate-300">charlie@example.com</div>
              <div className="font-mono text-xs text-slate-400">Password: <span className="text-slate-200">UserPass1234!</span></div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};


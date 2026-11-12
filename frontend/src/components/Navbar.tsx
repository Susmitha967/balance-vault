import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, LogOut, User, Lock, Terminal } from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { api } from '../services/api.js';

export const Navbar: React.FC = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [ledgerStatus, setLedgerStatus] = useState<{ verified: boolean; count: number } | null>(null);

  useEffect(() => {
    const checkProof = async () => {
      try {
        const res = await api.get('/api/ledger/verify');
        if (res.data?.success) {
          setLedgerStatus({
            verified: res.data.data.valid,
            count: res.data.data.totalEntries,
          });
        }
      } catch (e) {
        // Silently skip if backend not reachable
      }
    };
    checkProof();
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="bg-slate-900/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <Link to="/" className="flex items-center space-x-2.5 group">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:scale-105 transition-transform">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg text-slate-100 tracking-tight">
                Balance<span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400 font-extrabold">Vault</span>
              </span>
              <span className="hidden sm:inline-block ml-2 px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider bg-slate-800 text-slate-300 rounded border border-slate-700">Provable Ledger</span>
            </div>
          </Link>
        </div>

        {/* Status Pill & User Menu */}
        <div className="flex items-center space-x-4">
          {/* Cryptographic Ledger Health Indicator */}
          <Link
            to="/verify-ledger"
            className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-xs transition-colors"
            title="Inspect Provable Cryptographic Ledger Hash Chain"
          >
            {ledgerStatus?.verified ? (
              <>
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-slate-300">Ledger:</span>
                <span className="text-emerald-400 font-mono font-medium">PROVEN ({ledgerStatus.count})</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span className="text-slate-300 font-mono">Verify Proof</span>
              </>
            )}
          </Link>

          {user ? (
            <div className="flex items-center space-x-3">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-medium text-slate-200">{user.fullName}</div>
                <div className="text-[10px] text-slate-400 font-mono">{user.role} • {user.email}</div>
              </div>

              <div className="h-8 w-px bg-slate-800 hidden sm:block" />

              <button
                onClick={handleLogout}
                className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <Link
                to="/login"
                className="text-xs font-medium text-slate-300 hover:text-white px-3 py-1.5 rounded-lg hover:bg-slate-800 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="text-xs font-semibold bg-emerald-500 hover:bg-emerald-600 text-slate-950 px-3.5 py-1.5 rounded-lg transition-colors"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};


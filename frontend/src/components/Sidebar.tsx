import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  ShieldCheck,
  FileCheck2,
  Users,
  ScrollText,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';

export const Sidebar: React.FC = () => {
  const { user, isAdmin } = useAuth();

  const userNavItems = [
    { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Accounts', to: '/accounts', icon: Wallet },
    { label: 'Transfer Funds', to: '/transfer', icon: ArrowLeftRight },
    { label: 'KYC Onboarding', to: '/onboarding', icon: FileCheck2 },
    { label: 'Ledger Proof', to: '/verify-ledger', icon: ShieldCheck },
  ];

  const adminNavItems = [
    { label: 'Admin Metrics', to: '/admin', icon: LayoutDashboard },
    { label: 'User Directory', to: '/admin/users', icon: Users },
    { label: 'Onboarding Queue', to: '/admin/onboarding', icon: FileCheck2 },
    { label: 'Audit Trail', to: '/admin/audit-logs', icon: ScrollText },
    { label: 'Ledger Audit & Proof', to: '/admin/ledger-proof', icon: ShieldCheck },
  ];

  const activeClass = 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500 font-medium';
  const inactiveClass = 'text-slate-400 hover:text-slate-200 hover:bg-slate-850/60 font-normal border-l-2 border-transparent';

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 min-h-[calc(100vh-4rem)]">
      <div className="p-4 space-y-6 flex-1">
        {/* User Navigation */}
        <div>
          <div className="px-3 mb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider font-mono">
            Account Management
          </div>
          <nav className="space-y-1">
            {userNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center space-x-3 px-3 py-2 rounded-r-lg text-sm transition-colors ${
                      isActive ? activeClass : inactiveClass
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Administrator Section */}
        {isAdmin && (
          <div className="pt-4 border-t border-slate-800">
            <div className="px-3 mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-indigo-400 uppercase tracking-wider font-mono">
                Administrator
              </span>
              <span className="px-1.5 py-0.5 text-[9px] bg-indigo-500/20 text-indigo-300 rounded font-mono">
                SECURE
              </span>
            </div>
            <nav className="space-y-1">
              {adminNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center space-x-3 px-3 py-2 rounded-r-lg text-sm transition-colors ${
                        isActive ? 'bg-indigo-500/10 text-indigo-400 border-l-2 border-indigo-500 font-medium' : inactiveClass
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-800 text-[11px] text-slate-400 font-mono">
        <div>Snovasys Challenge 2026</div>
        <div className="text-slate-400 text-[10px]">Verifiable Double-Entry Core</div>
      </div>
    </aside>
  );
};


import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Mail, AlertCircle, ArrowRight } from 'lucide-react';
import { Button } from '../components/Button.js';
import { Card } from '../components/Card.js';
import { useAuth } from '../context/AuthContext.js';
import { api } from '../services/api.js';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await api.post('/api/auth/login', { email, password });
      if (res.data && typeof res.data === 'object' && res.data.success) {
        login(res.data.data.token, res.data.data.user);
        if (res.data.data.user.role === 'ADMIN') {
          navigate('/admin');
        } else {
          navigate('/dashboard');
        }
      } else if (typeof res.data === 'string' && res.data.includes('<!DOCTYPE')) {
        setError('Cannot reach backend: VITE_API_URL is missing in Vercel. Please add VITE_API_URL and redeploy.');
      } else {
        setError(res.data?.error?.message || 'Authentication failed. Unexpected server response.');
      }
    } catch (err: any) {
      const backendMessage = err.response?.data?.error?.message;
      if (backendMessage) {
        setError(backendMessage);
      } else if (err.response?.status === 405 || (typeof err.response?.data === 'string' && err.response.data.includes('<!DOCTYPE'))) {
        setError('Cannot reach backend: VITE_API_URL is missing in Vercel. Please add VITE_API_URL and redeploy.');
      } else if (err.message === 'Network Error' || !err.response) {
        setError('Cannot connect to backend server. Render backend may be starting up (cold start ~45s) or VITE_API_URL is incorrect.');
      } else {
        setError(err.message || 'Authentication failed. Please check credentials.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleFillDemo = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  return (
    <div className="max-w-md mx-auto pt-8 pb-16 px-4">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-slate-100">Sign in to BalanceVault</h1>
        <p className="text-sm text-slate-400 mt-2">
          Access your secure accounts and verifiable ledger journal
        </p>
      </div>

      {searchParams.get('expired') && (
        <div className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Your session has expired. Please sign in again.</span>
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <Button type="submit" className="w-full mt-2" isLoading={isLoading}>
            Sign In
          </Button>
        </form>

        <div className="mt-6 pt-6 border-t border-slate-800">
          <p className="text-xs text-slate-400 mb-3 text-center">Quick Demo Login Shortcuts:</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleFillDemo('admin@balancevault.internal', 'AdminPass1234!')}
              className="px-2.5 py-1.5 text-xs font-mono bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded text-indigo-400 text-left transition-colors"
            >
              👑 Admin Demo
            </button>
            <button
              type="button"
              onClick={() => handleFillDemo('alice@example.com', 'UserPass1234!')}
              className="px-2.5 py-1.5 text-xs font-mono bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded text-emerald-400 text-left transition-colors"
            >
              👤 Alice (Active)
            </button>
            <button
              type="button"
              onClick={() => handleFillDemo('bob@example.com', 'UserPass1234!')}
              className="px-2.5 py-1.5 text-xs font-mono bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded text-emerald-400 text-left transition-colors"
            >
              👤 Bob (Active)
            </button>
            <button
              type="button"
              onClick={() => handleFillDemo('charlie@example.com', 'UserPass1234!')}
              className="px-2.5 py-1.5 text-xs font-mono bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded text-amber-400 text-left transition-colors"
            >
              👤 Charlie (Pending)
            </button>
          </div>
        </div>
      </Card>

      <div className="mt-6 text-center text-xs text-slate-400">
        Don't have an account?{' '}
        <Link to="/register" className="text-emerald-400 hover:text-emerald-300 font-medium">
          Create one now
        </Link>
      </div>
    </div>
  );
};


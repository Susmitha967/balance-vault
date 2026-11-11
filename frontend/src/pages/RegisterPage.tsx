import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, User, AlertCircle } from 'lucide-react';
import { Button } from '../components/Button.js';
import { Card } from '../components/Card.js';
import { useAuth } from '../context/AuthContext.js';
import { api } from '../services/api.js';

export const RegisterPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await api.post('/api/auth/register', {
        email,
        fullName,
        password,
      });

      if (res.data && typeof res.data === 'object' && res.data.success) {
        login(res.data.data.token, res.data.data.user);
        navigate('/onboarding');
      } else if (typeof res.data === 'string' && res.data.includes('<!DOCTYPE')) {
        setError('Cannot reach backend: VITE_API_URL is missing in Vercel. Please add VITE_API_URL and redeploy.');
      } else {
        setError(res.data?.error?.message || 'Registration failed. Unexpected server response.');
      }
    } catch (err: any) {
      const backendMessage = err.response?.data?.error?.message;
      const details = err.response?.data?.error?.details;
      if (backendMessage) {
        if (Array.isArray(details) && details.length > 0) {
          setError(`${backendMessage}: ${details.map((d: any) => d.message || d).join(', ')}`);
        } else {
          setError(backendMessage);
        }
      } else if (err.response?.status === 405 || (typeof err.response?.data === 'string' && err.response.data.includes('<!DOCTYPE'))) {
        setError('Cannot reach backend: VITE_API_URL is missing in Vercel. Please add VITE_API_URL and redeploy.');
      } else if (err.message === 'Network Error' || !err.response) {
        setError('Cannot connect to backend server. Render backend may be starting up (cold start ~45s) or VITE_API_URL is incorrect.');
      } else {
        setError(err.message || 'Registration failed. Please check inputs.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto pt-8 pb-16 px-4">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-slate-100">Create BalanceVault Account</h1>
        <p className="text-sm text-slate-400 mt-2">
          Open a new account backed by our verifiable double-entry ledger
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Legal Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="John Doe"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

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
                placeholder="Min 8 characters"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Confirm Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          <Button type="submit" className="w-full mt-2" isLoading={isLoading}>
            Create Account & Continue to KYC
          </Button>
        </form>
      </Card>

      <div className="mt-6 text-center text-xs text-slate-400">
        Already registered?{' '}
        <Link to="/login" className="text-emerald-400 hover:text-emerald-300 font-medium">
          Sign in here
        </Link>
      </div>
    </div>
  );
};


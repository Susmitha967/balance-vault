import React, { useState, useEffect } from 'react';
import { FileCheck2, ShieldCheck, AlertCircle, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { Card } from '../components/Card.js';
import { Button } from '../components/Button.js';
import { Badge } from '../components/Badge.js';
import { useAuth } from '../context/AuthContext.js';
import { api } from '../services/api.js';

export const OnboardingPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [governmentIdType, setGovernmentIdType] = useState('PASSPORT');
  const [governmentIdNumber, setGovernmentIdNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<string>('NOT_SUBMITTED');
  const [rejectionReason, setRejectionReason] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (user?.onboarding) {
      setStatus(user.onboarding.status);
      setDateOfBirth(user.onboarding.dateOfBirth || '');
      setAddress(user.onboarding.address || '');
      setGovernmentIdType(user.onboarding.governmentIdType || 'PASSPORT');
      setGovernmentIdNumber(user.onboarding.governmentIdNumber || '');
      setRejectionReason(user.onboarding.rejectionReason || null);
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsLoading(true);

    try {
      const res = await api.post('/api/onboarding/submit', {
        dateOfBirth,
        address,
        governmentIdType,
        governmentIdNumber,
      });

      if (res.data?.success) {
        setSuccess('Application submitted successfully for administrator review.');
        await refreshUser();
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Onboarding submission failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100 flex items-center space-x-2">
          <FileCheck2 className="w-6 h-6 text-emerald-400" />
          <span>Identity Verification & Onboarding</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          KYC verification enables active money movement and transfer rights
        </p>
      </div>

      {status === 'APPROVED' ? (
        <Card className="border-emerald-500/30 text-center py-8">
          <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center text-emerald-400 mx-auto mb-3">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-100">Identity Fully Verified</h2>
          <p className="text-xs text-slate-400 mt-1">
            Your account is verified and all financial accounts are operational.
          </p>
          <div className="mt-4 inline-block">
            <Badge status="APPROVED" />
          </div>
        </Card>
      ) : status === 'PENDING' ? (
        <Card className="border-amber-500/30 text-center py-8">
          <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 rounded-full flex items-center justify-center text-amber-400 mx-auto mb-3">
            <Clock className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-100">Application Under Review</h2>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Your KYC application is in the administrator approval queue. Once verified, your account status will transition to ACTIVE.
          </p>
          <div className="mt-4 inline-block">
            <Badge status="PENDING_APPROVAL" />
          </div>
        </Card>
      ) : (
        <Card title="KYC Information Form" subtitle="Submit your identification details">
          {status === 'REJECTED' && (
            <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
              <div className="font-semibold flex items-center space-x-1.5 mb-1">
                <XCircle className="w-4 h-4" />
                <span>Previous Application Rejected</span>
              </div>
              <p>Reason: {rejectionReason || 'Please review your identification information.'}</p>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Date of Birth</label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Residential Address</label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street address, City, Country"
                required
                rows={3}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Government ID Type</label>
              <select
                value={governmentIdType}
                onChange={(e) => setGovernmentIdType(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              >
                <option value="PASSPORT">Passport</option>
                <option value="NATIONAL_ID">National Identity Card</option>
                <option value="DRIVERS_LICENSE">Driver's License</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Government ID Number</label>
              <input
                type="text"
                value={governmentIdNumber}
                onChange={(e) => setGovernmentIdNumber(e.target.value)}
                placeholder="e.g. USA-12345678"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <Button type="submit" className="w-full" isLoading={isLoading}>
              Submit for Verification
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
};


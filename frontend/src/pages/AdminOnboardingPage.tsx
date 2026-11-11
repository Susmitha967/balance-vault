import React, { useState, useEffect } from 'react';
import { FileCheck2, Check, X, ShieldAlert, Eye } from 'lucide-react';
import { Card } from '../components/Card.js';
import { Button } from '../components/Button.js';
import { Badge } from '../components/Badge.js';
import { api } from '../services/api.js';

export const AdminOnboardingPage: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchQueue = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/api/admin/users?limit=50');
      if (res.data?.success) {
        // Filter users who have submitted onboarding
        const applicants = res.data.data.filter((u: any) => u.onboarding && u.onboarding.status === 'PENDING');
        setUsers(applicants);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  const handleReview = async (onboardingId: string, status: 'APPROVED' | 'REJECTED') => {
    setActionLoading(true);
    try {
      const res = await api.post(`/api/admin/onboarding/${onboardingId}/review`, {
        status,
        rejectionReason: status === 'REJECTED' ? rejectionReason || 'Information verification failed' : undefined,
      });

      if (res.data?.success) {
        setSelectedApp(null);
        setRejectionReason('');
        await fetchQueue();
      }
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Review failed.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100 flex items-center space-x-2">
          <FileCheck2 className="w-6 h-6 text-amber-400" />
          <span>KYC Onboarding Approval Queue</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Review customer identity documents and activate financial account rights
        </p>
      </div>

      <Card>
        {users.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <Check className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <p className="font-semibold text-slate-200">Onboarding Queue Clear</p>
            <p className="text-xs mt-1">All submitted applicant verifications have been processed.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-3">Applicant Name</th>
                  <th className="pb-3">Email</th>
                  <th className="pb-3">ID Type</th>
                  <th className="pb-3">ID Number</th>
                  <th className="pb-3">Submitted At</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-850/40">
                    <td className="py-3 font-semibold text-slate-100">{u.fullName}</td>
                    <td className="py-3 text-slate-400">{u.email}</td>
                    <td className="py-3 text-slate-300">{u.onboarding.governmentIdType}</td>
                    <td className="py-3 text-emerald-400">{u.onboarding.governmentIdNumber}</td>
                    <td className="py-3 text-slate-400">
                      {new Date(u.onboarding.submittedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 text-right">
                      <Button
                        size="sm"
                        onClick={() => setSelectedApp(u)}
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
                      >
                        Inspect Application
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Review Dialog Modal */}
      {selectedApp && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-lg w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100">Review Identity Verification</h3>
            <p className="text-xs text-slate-400 mt-1">Applicant: {selectedApp.fullName} ({selectedApp.email})</p>

            <div className="mt-4 p-4 bg-slate-950 rounded-lg border border-slate-800 space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Date of Birth:</span>
                <span className="text-slate-200">{selectedApp.onboarding.dateOfBirth}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Residential Address:</span>
                <span className="text-slate-200">{selectedApp.onboarding.address}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">ID Document Type:</span>
                <span className="text-slate-200">{selectedApp.onboarding.governmentIdType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">ID Document Number:</span>
                <span className="text-emerald-400 font-bold">{selectedApp.onboarding.governmentIdNumber}</span>
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Rejection Reason (Only if rejecting)
              </label>
              <input
                type="text"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Identity document number invalid or expired"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="mt-6 flex items-center justify-between pt-4 border-t border-slate-800">
              <Button variant="ghost" type="button" onClick={() => setSelectedApp(null)}>
                Cancel
              </Button>

              <div className="flex space-x-2">
                <Button
                  variant="danger"
                  isLoading={actionLoading}
                  onClick={() => handleReview(selectedApp.onboarding.id, 'REJECTED')}
                >
                  Reject Application
                </Button>
                <Button
                  variant="primary"
                  isLoading={actionLoading}
                  onClick={() => handleReview(selectedApp.onboarding.id, 'APPROVED')}
                >
                  Approve & Activate Accounts
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


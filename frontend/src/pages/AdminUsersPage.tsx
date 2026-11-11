import React, { useState, useEffect } from 'react';
import { Users, Shield, UserX, UserCheck, AlertCircle } from 'lucide-react';
import { Card } from '../components/Card.js';
import { Button } from '../components/Button.js';
import { Badge } from '../components/Badge.js';
import { api, formatCurrency } from '../services/api.js';
import { User } from '../types/index.js';

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await api.get(`/api/admin/users?page=${page}&limit=10`);
      if (res.data?.success) {
        setUsers(res.data.data);
        setTotalPages(res.data.pagination.totalPages);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page]);

  const toggleUserStatus = async (user: User) => {
    const newStatus = user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const confirmMsg = `Are you sure you want to change status of ${user.email} to ${newStatus}?`;
    if (!window.confirm(confirmMsg)) return;

    setActionLoading(user.id);
    try {
      const res = await api.patch(`/api/admin/users/${user.id}/status`, { status: newStatus });
      if (res.data?.success) {
        await fetchUsers();
      }
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Status update failed.');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center space-x-2">
            <Users className="w-6 h-6 text-indigo-400" />
            <span>User Directory & Governance</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage account holders, roles, account statuses, and access permissions
          </p>
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono">
                <th className="pb-3">User</th>
                <th className="pb-3">Role</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">KYC Status</th>
                <th className="pb-3">Accounts</th>
                <th className="pb-3">Registered</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-850/40">
                  <td className="py-3">
                    <div className="font-semibold text-slate-100">{u.fullName}</div>
                    <div className="text-[11px] text-slate-400">{u.email}</div>
                  </td>
                  <td className="py-3">
                    <Badge status={u.role} size="sm" />
                  </td>
                  <td className="py-3">
                    <Badge status={u.status} size="sm" />
                  </td>
                  <td className="py-3">
                    <Badge status={u.onboarding?.status || 'NOT_SUBMITTED'} size="sm" />
                  </td>
                  <td className="py-3 text-slate-300">
                    {u.accounts?.length || 0} account(s)
                  </td>
                  <td className="py-3 text-slate-400">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 text-right">
                    {u.role !== 'ADMIN' && (
                      <Button
                        size="sm"
                        variant={u.status === 'ACTIVE' ? 'danger' : 'secondary'}
                        onClick={() => toggleUserStatus(u)}
                        isLoading={actionLoading === u.id}
                      >
                        {u.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-4 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div>Page {page} of {totalPages || 1}</div>
          <div className="flex space-x-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};


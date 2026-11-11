import React, { useState, useEffect } from 'react';
import { ScrollText, Filter, ShieldCheck, Terminal, Search } from 'lucide-react';
import { Card } from '../components/Card.js';
import { Button } from '../components/Button.js';
import { Badge } from '../components/Badge.js';
import { api } from '../services/api.js';
import { AuditLog } from '../types/index.js';

export const AdminAuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedMetadata, setSelectedMetadata] = useState<any | null>(null);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '15',
      });
      if (actionFilter) params.append('action', actionFilter);
      if (statusFilter) params.append('status', statusFilter);

      const res = await api.get(`/api/admin/audit-logs?${params.toString()}`);
      if (res.data?.success) {
        setLogs(res.data.data);
        setTotalPages(res.data.pagination.totalPages);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center space-x-2">
            <ScrollText className="w-6 h-6 text-indigo-400" />
            <span>Tamper-Evident System Audit Trail</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Append-only security log • Protected against application-level modification
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20 font-mono">
          <ShieldCheck className="w-4 h-4" />
          <span>Non-Deletable Ledger</span>
        </div>
      </div>

      {/* Filter Bar */}
      <Card>
        <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[200px]">
            <input
              type="text"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              placeholder="Search by action (e.g. TRANSFER, LOGIN, ONBOARDING)..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
          >
            <option value="">All Statuses</option>
            <option value="SUCCESS">Success Only</option>
            <option value="FAILURE">Failure Only</option>
          </select>

          <Button type="submit" size="sm" variant="secondary" leftIcon={<Search className="w-3.5 h-3.5" />}>
            Filter
          </Button>
        </form>
      </Card>

      {/* Audit Log Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-3">Timestamp</th>
                <th className="pb-3">Action</th>
                <th className="pb-3">Actor</th>
                <th className="pb-3">Role</th>
                <th className="pb-3">Resource</th>
                <th className="pb-3">Status</th>
                <th className="pb-3">IP Address</th>
                <th className="pb-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No matching audit records found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-850/40">
                    <td className="py-3 text-slate-400">
                      {new Date(log.createdAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </td>
                    <td className="py-3 font-semibold text-slate-200">{log.action}</td>
                    <td className="py-3 text-slate-300">{log.actorEmail || 'System / Unauth'}</td>
                    <td className="py-3">
                      <Badge status={log.actorRole || 'SYSTEM'} size="sm" />
                    </td>
                    <td className="py-3 text-slate-400">
                      {log.resourceType} {log.resourceId ? `(${log.resourceId.slice(0, 8)}...)` : ''}
                    </td>
                    <td className="py-3">
                      <Badge status={log.status} size="sm" />
                    </td>
                    <td className="py-3 text-slate-400">{log.ipAddress || '127.0.0.1'}</td>
                    <td className="py-3 text-right">
                      {log.metadata && (
                        <button
                          onClick={() => setSelectedMetadata(log.metadata)}
                          className="text-indigo-400 hover:text-indigo-300 underline font-sans text-xs"
                        >
                          View Meta
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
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

      {/* Metadata JSON Modal */}
      {selectedMetadata && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-lg w-full p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-100 flex items-center space-x-2">
              <Terminal className="w-4 h-4 text-indigo-400" />
              <span>Audit Event Metadata</span>
            </h3>
            <pre className="mt-4 p-4 bg-slate-950 rounded-lg border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto max-h-80">
              {JSON.stringify(selectedMetadata, null, 2)}
            </pre>
            <div className="mt-4 flex justify-end">
              <Button size="sm" variant="secondary" onClick={() => setSelectedMetadata(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


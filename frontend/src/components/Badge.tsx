import React from 'react';

interface BadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({ status, size = 'md' }) => {
  let colorStyles = 'bg-slate-800 text-slate-300 border-slate-700';

  const normalized = status.toUpperCase();

  switch (normalized) {
    case 'ACTIVE':
    case 'APPROVED':
    case 'COMPLETED':
    case 'SUCCESS':
      colorStyles = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      break;
    case 'PENDING':
    case 'PENDING_APPROVAL':
      colorStyles = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      break;
    case 'FROZEN':
    case 'SUSPENDED':
      colorStyles = 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
      break;
    case 'REJECTED':
    case 'FAILED':
    case 'CLOSED':
    case 'INACTIVE':
      colorStyles = 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      break;
    case 'ADMIN':
      colorStyles = 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      break;
    case 'USER':
      colorStyles = 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      break;
    case 'CHECKING':
    case 'SAVINGS':
    case 'VAULT':
      colorStyles = 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      break;
    case 'DEBIT':
      colorStyles = 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      break;
    case 'CREDIT':
      colorStyles = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      break;
  }

  const sizeStyles = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs font-medium';

  return (
    <span className={`inline-flex items-center rounded-full border ${sizeStyles} ${colorStyles}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-80" />
      {status.replace(/_/g, ' ')}
    </span>
  );
};


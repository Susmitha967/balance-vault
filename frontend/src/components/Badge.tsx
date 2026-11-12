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
      colorStyles = 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
      break;
    case 'PENDING':
    case 'PENDING_APPROVAL':
      colorStyles = 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      break;
    case 'FROZEN':
    case 'SUSPENDED':
      colorStyles = 'bg-sky-500/15 text-sky-400 border-sky-500/30';
      break;
    case 'REJECTED':
    case 'FAILED':
    case 'CLOSED':
    case 'INACTIVE':
      colorStyles = 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      break;
    case 'ADMIN':
      colorStyles = 'bg-purple-500/15 text-purple-300 border-purple-500/30';
      break;
    case 'USER':
      colorStyles = 'bg-blue-500/15 text-blue-300 border-blue-500/30';
      break;
    case 'CHECKING':
    case 'SAVINGS':
    case 'VAULT':
      colorStyles = 'bg-purple-500/15 text-purple-300 border-purple-500/30';
      break;
    case 'DEBIT':
      colorStyles = 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      break;
    case 'CREDIT':
      colorStyles = 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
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


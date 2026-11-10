export type Role = 'USER' | 'ADMIN' | 'AUDITOR';
export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
export type OnboardingStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'NOT_SUBMITTED';
export type AccountType = 'CHECKING' | 'SAVINGS' | 'VAULT' | 'SYSTEM_RESERVE';
export type AccountStatus = 'PENDING_APPROVAL' | 'ACTIVE' | 'FROZEN' | 'CLOSED';
export type TransactionType = 'DEPOSIT' | 'WITHDRAWAL' | 'TRANSFER';
export type TransactionStatus = 'COMPLETED' | 'FAILED' | 'REVERSED';
export type LedgerEntryType = 'DEBIT' | 'CREDIT';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  status: UserStatus;
  createdAt: string;
  onboarding?: Onboarding | null;
  accounts?: Account[];
}

export interface Onboarding {
  id: string;
  userId: string;
  dateOfBirth: string;
  address: string;
  governmentIdType: string;
  governmentIdNumber: string;
  status: OnboardingStatus;
  rejectionReason?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  submittedAt: string;
}

export interface Account {
  id: string;
  accountNumber: string;
  userId: string;
  accountType: AccountType;
  currency: string;
  balanceCents: string | number;
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
  ledgerEntries?: LedgerEntry[];
  _count?: {
    ledgerEntries: number;
  };
}

export interface Transaction {
  id: string;
  reference: string;
  type: TransactionType;
  amountCents: string | number;
  currency: string;
  description?: string;
  sourceAccountId?: string;
  destinationAccountId?: string;
  status: TransactionStatus;
  createdAt: string;
  ledgerEntries?: LedgerEntry[];
}

export interface LedgerEntry {
  id: string;
  transactionId: string;
  accountId: string;
  entryType: LedgerEntryType;
  amountCents: string | number;
  balanceAfterCents: string | number;
  sequenceNumber: string | number;
  prevHash: string;
  entryHash: string;
  createdAt: string;
  account?: {
    accountNumber: string;
    accountType: string;
  };
  transaction?: {
    reference: string;
    type: string;
    description?: string;
  };
}

export interface AuditLog {
  id: string;
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  status: 'SUCCESS' | 'FAILURE';
  metadata?: Record<string, any> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
}

export interface PlatformMetrics {
  users: {
    total: number;
    active: number;
    inactive: number;
    pendingOnboarding: number;
  };
  accounts: {
    total: number;
    totalBalanceCents: string;
    totalBalanceDollars: string;
  };
  transactions: {
    total: number;
  };
  ledger: {
    integrityVerified: boolean;
    totalEntries: number;
    latestHash?: string;
  };
  recentActivity: AuditLog[];
}


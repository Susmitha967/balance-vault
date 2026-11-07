import crypto from 'crypto';
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, SALT_ROUNDS);
};

export const verifyPassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

export const generateReference = (prefix: string = 'TXN'): string => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomHex = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}-${dateStr}-${randomHex}`;
};

export const generateAccountNumber = (): string => {
  const randomDigits = Math.floor(10000000 + Math.random() * 90000000); // 8 digits
  return `BV-${randomDigits}`;
};

export const computeEntryHash = (
  prevHash: string,
  sequenceNumber: bigint | number | string,
  transactionId: string,
  accountId: string,
  entryType: string,
  amountCents: bigint | number | string,
  balanceAfterCents: bigint | number | string,
  createdAt: Date | string
): string => {
  const timestamp = typeof createdAt === 'string' ? createdAt : createdAt.toISOString();
  const rawPayload = `${prevHash}|${sequenceNumber.toString()}|${transactionId}|${accountId}|${entryType}|${amountCents.toString()}|${balanceAfterCents.toString()}|${timestamp}`;
  return crypto.createHash('sha256').update(rawPayload).digest('hex');
};

export const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';


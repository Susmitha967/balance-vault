import { describe, it, expect } from 'vitest';
import { computeEntryHash, GENESIS_HASH } from '../src/utils/crypto.js';

describe('Ledger Cryptographic Proof & Hash-Chaining', () => {
  it('should compute deterministic SHA-256 hash for ledger entry', () => {
    const timestamp = new Date('2026-11-11T12:00:00.000Z');
    const hash1 = computeEntryHash(
      GENESIS_HASH,
      BigInt(1),
      'txn-123',
      'acc-456',
      'DEBIT',
      BigInt(1000),
      BigInt(9000),
      timestamp
    );

    const hash2 = computeEntryHash(
      GENESIS_HASH,
      BigInt(1),
      'txn-123',
      'acc-456',
      'DEBIT',
      BigInt(1000),
      BigInt(9000),
      timestamp
    );

    expect(hash1).toBe(hash2);
    expect(hash1).toMatch(/^[a-f0-9]{64}$/); // Valid SHA-256 hex string
  });

  it('should change the hash if any payload attribute is altered (tamper detection)', () => {
    const timestamp = new Date('2026-11-11T12:00:00.000Z');
    const originalHash = computeEntryHash(
      GENESIS_HASH,
      BigInt(1),
      'txn-123',
      'acc-456',
      'CREDIT',
      BigInt(5000), // $50.00
      BigInt(5000),
      timestamp
    );

    // Attacker modifies the amount to $50,000 without recalculating the hash
    const tamperedHash = computeEntryHash(
      GENESIS_HASH,
      BigInt(1),
      'txn-123',
      'acc-456',
      'CREDIT',
      BigInt(5000000), // Tampered amount
      BigInt(5000000),
      timestamp
    );

    expect(originalHash).not.toBe(tamperedHash);
  });

  it('should preserve chain link from previous entry to next entry', () => {
    const time1 = new Date('2026-11-11T12:00:00.000Z');
    const time2 = new Date('2026-11-11T12:01:00.000Z');

    const entry1Hash = computeEntryHash(
      GENESIS_HASH,
      BigInt(1),
      'txn-1',
      'acc-reserve',
      'DEBIT',
      BigInt(20000),
      BigInt(80000),
      time1
    );

    const entry2Hash = computeEntryHash(
      entry1Hash, // Chained to entry1
      BigInt(2),
      'txn-1',
      'acc-user',
      'CREDIT',
      BigInt(20000),
      BigInt(20000),
      time2
    );

    expect(entry2Hash).toBeDefined();
    expect(entry1Hash).not.toBe(entry2Hash);
  });
});


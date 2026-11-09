import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const prisma = new PrismaClient();

const GENESIS_HASH = '0000000000000000000000000000000000000000000000000000000000000000';

function computeHash(
  prevHash: string,
  seq: bigint,
  txnId: string,
  accId: string,
  type: string,
  amount: bigint,
  balAfter: bigint,
  date: Date
) {
  const payload = `${prevHash}|${seq.toString()}|${txnId}|${accId}|${type}|${amount.toString()}|${balAfter.toString()}|${date.toISOString()}`;
  return crypto.createHash('sha256').update(payload).digest('hex');
}

async function main() {
  console.log('🌱 Seeding BalanceVault synthetic demonstration data...');

  // Clean existing data in reverse order of foreign keys
  await prisma.idempotencyKey.deleteMany();
  await prisma.ledgerEntry.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.account.deleteMany();
  await prisma.onboarding.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.user.deleteMany();

  const hashedAdminPass = await bcrypt.hash('AdminPass1234!', 10);
  const hashedUserPass = await bcrypt.hash('UserPass1234!', 10);

  // 1. Create System Reserve User and Account
  const systemUser = await prisma.user.create({
    data: {
      email: 'system-reserve@balancevault.internal',
      fullName: 'System Reserve Service',
      passwordHash: 'RESERVED_KEY',
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  const reserveAccount = await prisma.account.create({
    data: {
      accountNumber: 'BV-RESERVE-000000',
      userId: systemUser.id,
      accountType: 'SYSTEM_RESERVE',
      currency: 'USD',
      balanceCents: BigInt(99999250000), // Reserve after deposits
      status: 'ACTIVE',
    },
  });

  // 2. Create Master Administrator
  const admin = await prisma.user.create({
    data: {
      email: 'admin@balancevault.internal',
      fullName: 'System Administrator',
      passwordHash: hashedAdminPass,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  // 3. Create Demo User 1: Alice (Active & Onboarded)
  const alice = await prisma.user.create({
    data: {
      email: 'alice@example.com',
      fullName: 'Alice Walker',
      passwordHash: hashedUserPass,
      role: 'USER',
      status: 'ACTIVE',
      onboarding: {
        create: {
          dateOfBirth: '1995-04-12',
          address: '742 Evergreen Terrace, Springfield',
          governmentIdType: 'PASSPORT',
          governmentIdNumber: 'USA-99887711',
          status: 'APPROVED',
          reviewedBy: admin.id,
          reviewedAt: new Date(),
        },
      },
    },
  });

  const aliceAccount = await prisma.account.create({
    data: {
      accountNumber: 'BV-10001001',
      userId: alice.id,
      accountType: 'CHECKING',
      currency: 'USD',
      balanceCents: BigInt(475000), // $4,750.00 ($5,000 - $250 transfer)
      status: 'ACTIVE',
    },
  });

  // 4. Create Demo User 2: Bob (Active & Onboarded)
  const bob = await prisma.user.create({
    data: {
      email: 'bob@example.com',
      fullName: 'Bob Martinez',
      passwordHash: hashedUserPass,
      role: 'USER',
      status: 'ACTIVE',
      onboarding: {
        create: {
          dateOfBirth: '1992-09-28',
          address: '221B Baker Street, London',
          governmentIdType: 'NATIONAL_ID',
          governmentIdNumber: 'UK-44332211',
          status: 'APPROVED',
          reviewedBy: admin.id,
          reviewedAt: new Date(),
        },
      },
    },
  });

  const bobAccount = await prisma.account.create({
    data: {
      accountNumber: 'BV-10002002',
      userId: bob.id,
      accountType: 'CHECKING',
      currency: 'USD',
      balanceCents: BigInt(275000), // $2,750.00 ($2,500 + $250 received)
      status: 'ACTIVE',
    },
  });

  // 5. Create Demo User 3: Charlie (Pending Onboarding Review)
  const charlie = await prisma.user.create({
    data: {
      email: 'charlie@example.com',
      fullName: 'Charlie Davis',
      passwordHash: hashedUserPass,
      role: 'USER',
      status: 'ACTIVE',
      onboarding: {
        create: {
          dateOfBirth: '1998-11-03',
          address: '42 Wallaby Way, Sydney',
          governmentIdType: 'DRIVERS_LICENSE',
          governmentIdNumber: 'AUS-55443322',
          status: 'PENDING',
        },
      },
    },
  });

  await prisma.account.create({
    data: {
      accountNumber: 'BV-10003003',
      userId: charlie.id,
      accountType: 'CHECKING',
      currency: 'USD',
      balanceCents: BigInt(0),
      status: 'PENDING_APPROVAL',
    },
  });

  // 6. Build Initial Double-Entry Ledger and Hash-Chain Entries
  let currentSeq = BigInt(1);
  let currentPrevHash = GENESIS_HASH;
  const now = new Date();

  // Transaction 1: Alice's Initial Deposit ($5,000)
  const txnDepositAlice = await prisma.transaction.create({
    data: {
      reference: 'TXN-202611-INIT0001',
      type: 'DEPOSIT',
      amountCents: BigInt(500000),
      currency: 'USD',
      description: 'Initial Onboarding Demo Deposit',
      sourceAccountId: reserveAccount.id,
      destinationAccountId: aliceAccount.id,
      status: 'COMPLETED',
    },
  });

  // Debit Reserve
  const hash1 = computeHash(currentPrevHash, currentSeq, txnDepositAlice.id, reserveAccount.id, 'DEBIT', BigInt(500000), BigInt(99999500000), now);
  await prisma.ledgerEntry.create({
    data: {
      transactionId: txnDepositAlice.id,
      accountId: reserveAccount.id,
      entryType: 'DEBIT',
      amountCents: BigInt(500000),
      balanceAfterCents: BigInt(99999500000),
      sequenceNumber: currentSeq,
      prevHash: currentPrevHash,
      entryHash: hash1,
      createdAt: now,
    },
  });
  currentPrevHash = hash1;
  currentSeq += BigInt(1);

  // Credit Alice
  const hash2 = computeHash(currentPrevHash, currentSeq, txnDepositAlice.id, aliceAccount.id, 'CREDIT', BigInt(500000), BigInt(500000), now);
  await prisma.ledgerEntry.create({
    data: {
      transactionId: txnDepositAlice.id,
      accountId: aliceAccount.id,
      entryType: 'CREDIT',
      amountCents: BigInt(500000),
      balanceAfterCents: BigInt(500000),
      sequenceNumber: currentSeq,
      prevHash: currentPrevHash,
      entryHash: hash2,
      createdAt: now,
    },
  });
  currentPrevHash = hash2;
  currentSeq += BigInt(1);

  // Transaction 2: Bob's Initial Deposit ($2,500)
  const txnDepositBob = await prisma.transaction.create({
    data: {
      reference: 'TXN-202611-INIT0002',
      type: 'DEPOSIT',
      amountCents: BigInt(250000),
      currency: 'USD',
      description: 'Initial Demo Deposit',
      sourceAccountId: reserveAccount.id,
      destinationAccountId: bobAccount.id,
      status: 'COMPLETED',
    },
  });

  // Debit Reserve
  const hash3 = computeHash(currentPrevHash, currentSeq, txnDepositBob.id, reserveAccount.id, 'DEBIT', BigInt(250000), BigInt(99999250000), now);
  await prisma.ledgerEntry.create({
    data: {
      transactionId: txnDepositBob.id,
      accountId: reserveAccount.id,
      entryType: 'DEBIT',
      amountCents: BigInt(250000),
      balanceAfterCents: BigInt(99999250000),
      sequenceNumber: currentSeq,
      prevHash: currentPrevHash,
      entryHash: hash3,
      createdAt: now,
    },
  });
  currentPrevHash = hash3;
  currentSeq += BigInt(1);

  // Credit Bob
  const hash4 = computeHash(currentPrevHash, currentSeq, txnDepositBob.id, bobAccount.id, 'CREDIT', BigInt(250000), BigInt(250000), now);
  await prisma.ledgerEntry.create({
    data: {
      transactionId: txnDepositBob.id,
      accountId: bobAccount.id,
      entryType: 'CREDIT',
      amountCents: BigInt(250000),
      balanceAfterCents: BigInt(250000),
      sequenceNumber: currentSeq,
      prevHash: currentPrevHash,
      entryHash: hash4,
      createdAt: now,
    },
  });
  currentPrevHash = hash4;
  currentSeq += BigInt(1);

  // Transaction 3: Alice transfers $250 to Bob
  const txnTransfer = await prisma.transaction.create({
    data: {
      reference: 'TXN-202611-TRF0001',
      type: 'TRANSFER',
      amountCents: BigInt(25000),
      currency: 'USD',
      description: 'Consulting Fee Payment',
      sourceAccountId: aliceAccount.id,
      destinationAccountId: bobAccount.id,
      status: 'COMPLETED',
    },
  });

  // Debit Alice
  const hash5 = computeHash(currentPrevHash, currentSeq, txnTransfer.id, aliceAccount.id, 'DEBIT', BigInt(25000), BigInt(475000), now);
  await prisma.ledgerEntry.create({
    data: {
      transactionId: txnTransfer.id,
      accountId: aliceAccount.id,
      entryType: 'DEBIT',
      amountCents: BigInt(25000),
      balanceAfterCents: BigInt(475000),
      sequenceNumber: currentSeq,
      prevHash: currentPrevHash,
      entryHash: hash5,
      createdAt: now,
    },
  });
  currentPrevHash = hash5;
  currentSeq += BigInt(1);

  // Credit Bob
  const hash6 = computeHash(currentPrevHash, currentSeq, txnTransfer.id, bobAccount.id, 'CREDIT', BigInt(25000), BigInt(275000), now);
  await prisma.ledgerEntry.create({
    data: {
      transactionId: txnTransfer.id,
      accountId: bobAccount.id,
      entryType: 'CREDIT',
      amountCents: BigInt(25000),
      balanceAfterCents: BigInt(275000),
      sequenceNumber: currentSeq,
      prevHash: currentPrevHash,
      entryHash: hash6,
      createdAt: now,
    },
  });

  // 7. Seed Initial Audit Logs
  await prisma.auditLog.createMany({
    data: [
      {
        actorId: admin.id,
        actorEmail: admin.email,
        actorRole: 'ADMIN',
        action: 'SYSTEM_BOOTSTRAPPED',
        resourceType: 'SYSTEM',
        status: 'SUCCESS',
        metadata: JSON.stringify({ message: 'BalanceVault demonstration platform initialized' }),
        createdAt: now,
      },
      {
        actorId: alice.id,
        actorEmail: alice.email,
        actorRole: 'USER',
        action: 'ONBOARDING_APPROVED',
        resourceType: 'ONBOARDING',
        resourceId: alice.id,
        status: 'SUCCESS',
        metadata: JSON.stringify({ approvedBy: admin.email }),
        createdAt: now,
      },
      {
        actorId: alice.id,
        actorEmail: alice.email,
        actorRole: 'USER',
        action: 'TRANSFER_COMPLETED',
        resourceType: 'TRANSACTION',
        resourceId: txnTransfer.id,
        status: 'SUCCESS',
        metadata: JSON.stringify({
          reference: txnTransfer.reference,
          amountDollars: '250.00',
          source: aliceAccount.accountNumber,
          destination: bobAccount.accountNumber,
        }),
        createdAt: now,
      },
    ],
  });

  console.log('✅ Seed complete!');
  console.log('----------------------------------------------------');
  console.log('Credentials for Testing:');
  console.log('👑 Admin:   admin@balancevault.internal  | AdminPass1234!');
  console.log('👤 User 1:  alice@example.com            | UserPass1234!');
  console.log('👤 User 2:  bob@example.com              | UserPass1234!');
  console.log('👤 User 3:  charlie@example.com          | UserPass1234! (Pending KYC)');
  console.log('----------------------------------------------------');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


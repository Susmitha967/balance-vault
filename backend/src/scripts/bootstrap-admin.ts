import { prisma } from '../lib/prisma.js';
import { hashPassword, generateAccountNumber } from '../utils/crypto.js';
import { LedgerService } from '../services/ledger.service.js';

async function bootstrap() {
  console.log('--- BalanceVault First Administrator Initialization ---');

  const adminEmail = process.env.ADMIN_INITIAL_EMAIL || 'admin@balancevault.internal';
  const adminPassword = process.env.ADMIN_INITIAL_PASSWORD || 'AdminPass1234!';
  const adminName = process.env.ADMIN_INITIAL_NAME || 'Master Administrator';

  const passwordHash = await hashPassword(adminPassword);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail.toLowerCase() },
    update: {
      fullName: adminName,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    create: {
      email: adminEmail.toLowerCase(),
      passwordHash,
      fullName: adminName,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });

  console.log(`✅ Administrator account confirmed:`);
  console.log(`   ID:    ${admin.id}`);
  console.log(`   Email: ${admin.email}`);
  console.log(`   Role:  ${admin.role}`);

  // Ensure system reserve account exists
  const reserveId = await LedgerService.getOrCreateSystemReserveAccount();
  console.log(`✅ System reserve account active (ID: ${reserveId})`);

  console.log('--- Bootstrap Completed Successfully ---');
}

bootstrap()
  .catch((e) => {
    console.error('Bootstrap failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


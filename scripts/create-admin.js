// Creates an admin, or changes an existing user's password and makes them an admin.
//
//   ADMIN_PASSWORD='...' node scripts/create-admin.js you@example.com          (writes to DATABASE_URL)
//   ADMIN_PASSWORD='...' node scripts/create-admin.js you@example.com --sql    (prints SQL for phpMyAdmin)
//
// The password is read from an environment variable so it does not stay in command arguments.
const bcrypt = require('bcryptjs');

const email = String(process.argv[2] || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';
if (!/^[^\s@'"\\]+@[^\s@'"\\]+\.[^\s@'"\\]+$/.test(email)) throw new Error('Give a valid email: node scripts/create-admin.js you@example.com');
if (password.length < 10) throw new Error('Set ADMIN_PASSWORD to at least 10 characters.');

(async () => {
  const passwordHash = await bcrypt.hash(password, 12);
  if (process.argv.includes('--sql')) {
    console.log(`INSERT INTO \`User\` (\`name\`, \`email\`, \`passwordHash\`, \`role\`, \`createdAt\`)
VALUES ('Admin', '${email}', '${passwordHash}', 'ADMIN', NOW(3))
ON DUPLICATE KEY UPDATE \`passwordHash\` = VALUES(\`passwordHash\`), \`role\` = 'ADMIN';
-- remove the sample admin if it was imported
DELETE FROM \`User\` WHERE \`email\` = 'admin@lidrah.com' AND \`email\` <> '${email}';`);
    return;
  }
  require('@next/env').loadEnvConfig(process.cwd(), false);
  const { PrismaClient } = require('@prisma/client');
  const { createAdapter } = require('../lib/db-adapter.cjs');
  const prisma = new PrismaClient({ adapter: createAdapter() });
  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: 'ADMIN' },
    create: { name: 'Admin', email, passwordHash, role: 'ADMIN' },
  });
  await prisma.$disconnect();
  console.log(`Admin ready: ${email}`);
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});

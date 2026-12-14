// Creates (or resets) the admin account: npm run create-admin
// Reads ADMIN_EMAIL, ADMIN_PASSWORD and optional ADMIN_NAME from the environment / .env.
// Same scrypt format as src/lib/auth/password.ts.
import { randomBytes, scryptSync } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';

if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
}
const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';
if (!email || password.length < 10) {
  console.error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 10 characters (in .env or the environment).');
  process.exit(1);
}
const salt = randomBytes(16);
const key = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
const passwordHash = `scrypt$16384$8$1$${salt.toString('hex')}$${key.toString('hex')}`;

const prisma = new PrismaClient();
const user = await prisma.user.upsert({
  where: { email },
  update: { passwordHash, role: 'ADMIN', active: true },
  create: { email, name: process.env.ADMIN_NAME || 'Admin', passwordHash, role: 'ADMIN' },
});
console.log(`Admin ready: ${user.email}`);
await prisma.$disconnect();

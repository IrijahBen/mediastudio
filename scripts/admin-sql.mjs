// Prints an SQL statement that creates (or resets) the first admin, to paste into phpPgAdmin.
// Use this if you cannot run "npm run create-admin" on the server.
// Usage: node scripts/admin-sql.mjs you@example.com "a-long-password" "Your Name"
import { randomBytes, scryptSync } from 'node:crypto';

const [emailArg, password = '', nameArg = 'Admin'] = process.argv.slice(2);
const email = (emailArg || '').trim().toLowerCase();
if (!email || password.length < 10) {
  console.error('Usage: node scripts/admin-sql.mjs <email> <password of 10+ characters> [name]');
  process.exit(1);
}
const q = (v) => `'${String(v).replace(/'/g, "''")}'`;
// Same scrypt format as src/lib/auth/password.ts
const salt = randomBytes(16);
const key = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
const hash = `scrypt$16384$8$1$${salt.toString('hex')}$${key.toString('hex')}`;
const id = `c${randomBytes(12).toString('hex')}`;

console.log(`INSERT INTO "User" ("id", "email", "name", "passwordHash", "role", "active", "createdAt", "updatedAt")
VALUES (${q(id)}, ${q(email)}, ${q(nameArg)}, ${q(hash)}, 'ADMIN', true, now(), now())
ON CONFLICT ("email") DO UPDATE SET "passwordHash" = EXCLUDED."passwordHash", "role" = 'ADMIN', "active" = true, "updatedAt" = now();`);

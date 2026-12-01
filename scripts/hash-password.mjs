#!/usr/bin/env node
/**
 * Create FORGE login credentials for your server's environment file.
 *   node scripts/hash-password.mjs
 * Prompts for a password (not echoed) and prints:
 *   FORGE_PASSWORD_HASH=scrypt:...   (store this — never the password itself)
 *   FORGE_SESSION_SECRET=...         (random; changing it signs everyone out)
 * Uses the same scrypt parameters as src/lib/auth.ts.
 */
import { randomBytes, scrypt } from 'node:crypto';
import { createInterface } from 'node:readline';

function ask(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const write = rl._writeToOutput?.bind(rl);
    rl.question(question, (answer) => { rl.close(); process.stdout.write('\n'); resolve(answer); });
    if (write) rl._writeToOutput = (s) => write(s.startsWith(question) ? s : '*'.repeat(s.length > 2 ? 0 : 1));
  });
}

const password = process.env.FORGE_NEW_PASSWORD ?? (await ask('New FORGE password: '));
if (!password || password.length < 12) {
  console.error('Use at least 12 characters.');
  process.exit(1);
}
if (!process.env.FORGE_NEW_PASSWORD) {
  const again = await ask('Repeat password: ');
  if (again !== password) { console.error('Passwords do not match.'); process.exit(1); }
}
const N = 2 ** 15, r = 8, p = 1;
const salt = randomBytes(16);
const hash = await new Promise((res, rej) =>
  scrypt(password.normalize('NFKC'), salt, 32, { N, r, p, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? rej(e) : res(k))),
);
console.log(`FORGE_PASSWORD_HASH=scrypt:${N}:${r}:${p}:${salt.toString('base64')}:${hash.toString('base64')}`);
console.log(`FORGE_SESSION_SECRET=${randomBytes(32).toString('base64url')}`);

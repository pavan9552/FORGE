/**
 * Checks the database-backed login throttle against a real database.
 * Requires DATABASE_URL (a test database — rows with keys "ip:198.51.100.*" and
 * "global" are created and removed).
 * Run: node node_modules/ts-node/dist/bin.js --transpile-only \
 *        --compiler-options '{"module":"commonjs","moduleResolution":"node"}' scripts/check-login-throttle.ts
 */
import Module from 'module';
import path from 'path';

// Resolve the "@/..." alias used in src/ (ts-node doesn't read tsconfig paths).
const M = Module as unknown as { _resolveFilename: (req: string, ...rest: unknown[]) => string };
const orig = M._resolveFilename;
M._resolveFilename = (req: string, ...rest: unknown[]) =>
  orig(req.startsWith('@/') ? path.join(__dirname, '..', 'src', req.slice(2)) : req, ...rest);

(async () => {
  const { loginBlockedFor, recordLoginFailure, clearLoginFailures } = await import('../src/lib/loginThrottle');
  const { prisma } = await import('../src/lib/prisma');
  let failed = 0;
  const check = (name: string, ok: boolean) => {
    if (!ok) failed++;
    console.log(`${ok ? '✓' : '✗'} ${name}`);
  };
  await prisma.loginThrottle.deleteMany({ where: { OR: [{ key: 'global' }, { key: { startsWith: 'ip:198.51.100.' } }] } });
  const now = Date.now();

  for (let i = 0; i < 5; i++) await recordLoginFailure('198.51.100.1', now);
  check('5 failures from one address → blocked', (await loginBlockedFor('198.51.100.1', now)) > 0);
  check('other addresses unaffected', (await loginBlockedFor('198.51.100.2', now)) === 0);
  check('window expires after 15 min', (await loginBlockedFor('198.51.100.1', now + 15 * 60 * 1000 + 1)) === 0);
  await clearLoginFailures('198.51.100.1');
  check('successful login clears the address', (await loginBlockedFor('198.51.100.1', now)) === 0);

  for (let i = 0; i < 50; i++) await recordLoginFailure(`198.51.100.${10 + i}`, now);
  check('50 failures across forged addresses → global block', (await loginBlockedFor('198.51.100.250', now)) > 0);

  // Concurrent failures must all be counted (atomic increment).
  await prisma.loginThrottle.deleteMany({ where: { OR: [{ key: 'global' }, { key: { startsWith: 'ip:198.51.100.' } }] } });
  await Promise.all(Array.from({ length: 5 }, () => recordLoginFailure('198.51.100.3', now)));
  const row = await prisma.loginThrottle.findUnique({ where: { key: 'ip:198.51.100.3' } });
  check('5 concurrent failures all counted', row?.count === 5);

  await prisma.loginThrottle.deleteMany({ where: { OR: [{ key: 'global' }, { key: { startsWith: 'ip:198.51.100.' } }] } });
  await prisma.$disconnect();
  console.log(failed ? `\n${failed} throttle check(s) failed` : '\nAll throttle checks passed');
  process.exitCode = failed ? 1 : 0;
})();

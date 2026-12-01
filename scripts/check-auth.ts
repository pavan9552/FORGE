/**
 * Unit checks for src/lib/auth.ts.
 * Run: node node_modules/ts-node/dist/bin.js --transpile-only \
 *        --compiler-options '{"module":"commonjs","moduleResolution":"node"}' scripts/check-auth.ts
 */
import * as auth from '../src/lib/auth';

let failed = 0;
const check = (name: string, ok: boolean) => {
  if (!ok) failed++;
  console.log(`${ok ? '✓' : '✗'} ${name}`);
};
const env = process.env as Record<string, string | undefined>;
const setEnv = (vars: Record<string, string | undefined>) => {
  for (const [k, v] of Object.entries(vars)) {
    if (v === undefined) delete env[k];
    else env[k] = v;
  }
};

(async () => {
  // Mode logic
  setEnv({ FORGE_PASSWORD_HASH: undefined, FORGE_SESSION_SECRET: undefined, NODE_ENV: 'development' });
  check('dev without config → auth off', auth.authMode() === 'disabled-dev');
  setEnv({ NODE_ENV: 'production' });
  check('production without config → LOCKED (never open)', auth.authMode() === 'locked');
  setEnv({ FORGE_PASSWORD_HASH: 'scrypt:1:2:3:x:y', FORGE_SESSION_SECRET: undefined });
  check('half-configured → locked', auth.authMode() === 'locked');
  setEnv({ FORGE_SESSION_SECRET: 'too-short' });
  check('short secret → locked', auth.authMode() === 'locked');

  // Password hashing
  const hash = await auth.hashPassword('correct horse battery staple');
  check('hash has no $ (safe in .env files)', !hash.includes('$'));
  check('correct password verifies', await auth.verifyPassword('correct horse battery staple', hash));
  check('wrong password rejected', !(await auth.verifyPassword('correct horse battery stapl', hash)));
  check('malformed hash rejected', !(await auth.verifyPassword('x', 'scrypt:abc')));

  // Sessions
  setEnv({ FORGE_PASSWORD_HASH: hash, FORGE_SESSION_SECRET: 'a'.repeat(40), NODE_ENV: 'production' });
  check('configured → enabled', auth.authMode() === 'enabled');
  const now = Date.now();
  const token = auth.createSessionToken(now);
  check('fresh token valid', auth.verifySessionToken(token, now));
  check('expired token rejected', !auth.verifySessionToken(token, now + (auth.SESSION_MAX_AGE_S + 1) * 1000));
  const [body, sig] = token.split('.');
  const forgedBody = Buffer.from(JSON.stringify({ v: 1, iat: 0, exp: 9_999_999_999, pw: 'xxxxxxxx' })).toString('base64url');
  check('forged payload rejected', !auth.verifySessionToken(`${forgedBody}.${sig}`, now));
  check('tampered signature rejected', !auth.verifySessionToken(`${body}.${sig.slice(0, -2)}AA`, now));
  setEnv({ FORGE_SESSION_SECRET: 'b'.repeat(40) });
  check('rotating the secret signs everyone out', !auth.verifySessionToken(token, now));
  setEnv({ FORGE_SESSION_SECRET: 'a'.repeat(40), FORGE_PASSWORD_HASH: await auth.hashPassword('a different password!') });
  check('changing the password signs everyone out', !auth.verifySessionToken(token, now));

  // (Login throttling is database-backed: see scripts/check-login-throttle.ts)

  console.log(failed ? `\n${failed} auth check(s) failed` : '\nAll auth checks passed');
  process.exitCode = failed ? 1 : 0;
})();

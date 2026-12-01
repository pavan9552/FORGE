#!/usr/bin/env node
/**
 * One-time copy of your existing FORGE SQLite data into Postgres.
 *
 *   DATABASE_URL=postgresql://...  node scripts/migrate-sqlite-to-postgres.mjs [path/to/dev.db] [--dry-run]
 *
 * - The SQLite file is opened READ-ONLY and never modified.
 * - The target must already have the schema (`npx prisma migrate deploy`) and
 *   must be EMPTY — the script refuses to merge into existing data.
 * - Converts SQLite encodings (dates stored as epoch ms, booleans as 0/1) using
 *   Prisma's own schema metadata, inserts tables in dependency order, and
 *   verifies every table's row count afterwards.
 * - Also imports data/local-ai.json and data/integrations.json if present.
 */
import { DatabaseSync } from 'node:sqlite';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { PrismaClient, Prisma } = require('@prisma/client');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const sqlitePath = args.find((a) => !a.startsWith('--')) ?? 'prisma/prisma/dev.db';

if (!process.env.DATABASE_URL?.startsWith('postgres')) {
  console.error('Set DATABASE_URL to your Postgres connection string.');
  process.exit(1);
}
if (!existsSync(sqlitePath)) {
  console.error(`SQLite file not found: ${sqlitePath}`);
  process.exit(1);
}

const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });
const prisma = new PrismaClient();
const models = Prisma.dmmf.datamodel.models;
const byName = new Map(models.map((m) => [m.name, m]));
const delegate = (name) => prisma[name[0].toLowerCase() + name.slice(1)];
const tableExists = (name) =>
  !!sqlite.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name = ?").get(name);

// ---- dependency order (FK target before FK owner); optional FKs that would
// ---- create a cycle are inserted as null and patched afterwards.
const deps = new Map(models.map((m) => [m.name, []]));
for (const m of models) {
  for (const f of m.fields) {
    if (f.kind === 'object' && f.relationFromFields?.length && f.type !== m.name) {
      deps.get(m.name).push({ target: f.type, fields: f.relationFromFields, optional: !f.isRequired });
    }
  }
}
// Order by REQUIRED links only (those can't be null), then defer any optional
// link that points to a table inserted later (e.g. User.activeProfileId).
const order = [];
const state = new Map();
function visit(name, stack = new Set()) {
  if (state.get(name) === 'done') return;
  if (stack.has(name)) throw new Error(`Required relation cycle involving ${name}`);
  stack.add(name);
  for (const d of deps.get(name)) if (!d.optional) visit(d.target, stack);
  stack.delete(name);
  state.set(name, 'done');
  order.push(name);
}
models.forEach((m) => visit(m.name));
const position = new Map(order.map((n, i) => [n, i]));
const deferred = new Map(); // model -> Set(fieldNames)
for (const [name, list] of deps) {
  for (const d of list) {
    if (d.optional && position.get(d.target) > position.get(name)) {
      if (!deferred.has(name)) deferred.set(name, new Set());
      d.fields.forEach((f) => deferred.get(name).add(f));
    }
  }
}

// Self-relations (none today) would also need deferral.
for (const m of models) {
  for (const f of m.fields) {
    if (f.kind === 'object' && f.relationFromFields?.length && f.type === m.name) {
      if (!deferred.has(m.name)) deferred.set(m.name, new Set());
      f.relationFromFields.forEach((x) => deferred.get(m.name).add(x));
    }
  }
}

function convert(model, row) {
  const out = {};
  for (const f of model.fields) {
    if (f.kind !== 'scalar' && f.kind !== 'enum') continue;
    if (!(f.name in row)) continue;
    let v = row[f.name];
    if (v === null || v === undefined) {
      out[f.name] = null;
      continue;
    }
    switch (f.type) {
      case 'DateTime':
        v = typeof v === 'number' || typeof v === 'bigint' ? new Date(Number(v)) : new Date(v);
        break;
      case 'Boolean':
        v = v === 1 || v === 1n || v === true || v === 'true';
        break;
      case 'Int':
        v = Number(v);
        break;
      case 'Float':
        v = Number(v);
        break;
      case 'BigInt':
        v = BigInt(v);
        break;
      default:
        v = typeof v === 'bigint' ? Number(v) : v;
    }
    out[f.name] = v;
  }
  return out;
}

async function main() {
  // Refuse to touch a database that already contains data.
  for (const name of order) {
    if (name === 'AppSetting' || name === 'LoginThrottle') continue;
    const n = await delegate(name).count();
    if (n > 0) {
      console.error(`Target database is not empty (${name} has ${n} rows). Nothing was changed.`);
      process.exit(1);
    }
  }

  const plan = order.filter(tableExists).map((name) => ({ name, rows: sqlite.prepare(`SELECT * FROM "${name}"`).all() }));
  const total = plan.reduce((a, p) => a + p.rows.length, 0);
  console.log(`Source: ${sqlitePath} — ${plan.length} tables, ${total} rows.`);
  if (deferred.size) console.log('Deferred links (patched after insert):', [...deferred].map(([m, s]) => `${m}.${[...s].join(',')}`).join('; '));
  if (dryRun) {
    plan.forEach((p) => console.log(`  ${p.name}: ${p.rows.length}`));
    console.log('Dry run — nothing written.');
    return;
  }

  const patches = [];
  for (const { name, rows } of plan) {
    const model = byName.get(name);
    const defer = deferred.get(name);
    const idField = model.fields.find((f) => f.isId)?.name;
    const data = rows.map((r) => {
      const d = convert(model, r);
      if (defer) {
        const patch = {};
        for (const f of defer) {
          if (d[f] != null) patch[f] = d[f];
          d[f] = null;
        }
        if (Object.keys(patch).length) patches.push({ name, id: d[idField], patch, idField });
      }
      return d;
    });
    for (let i = 0; i < data.length; i += 500) {
      await delegate(name).createMany({ data: data.slice(i, i + 500) });
    }
    console.log(`  ${name}: ${data.length}`);
  }
  for (const p of patches) {
    await delegate(p.name).update({ where: { [p.idField]: p.id }, data: p.patch });
  }
  if (patches.length) console.log(`  patched ${patches.length} deferred link(s)`);

  // Former settings files → AppSetting.
  for (const [file, key] of [['local-ai.json', 'local-ai'], ['integrations.json', 'integrations']]) {
    const path = join('data', file);
    if (existsSync(path)) {
      const value = readFileSync(path, 'utf8');
      JSON.parse(value);
      await prisma.appSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
      console.log(`  imported ${path} → AppSetting "${key}"`);
    }
  }

  // Verify.
  let mismatches = 0;
  for (const { name, rows } of plan) {
    const n = await delegate(name).count();
    if (n !== rows.length) {
      mismatches++;
      console.error(`  MISMATCH ${name}: source ${rows.length}, target ${n}`);
    }
  }
  console.log(mismatches ? `\n${mismatches} table(s) did not match.` : `\nDone — all ${plan.length} tables match (${total} rows).`);
  process.exitCode = mismatches ? 1 : 0;
}

main()
  .catch((e) => {
    console.error('Migration failed:', e.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    sqlite.close();
    await prisma.$disconnect();
  });

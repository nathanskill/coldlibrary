import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadStacks } from '../site/src/stacks.mjs';
import { loadCatalog, rateIds } from '../site/src/catalog.mjs';

// The ratings and tributes APIs reject any id missing from api/_lib/rate-ids.json, so a stale file
// silently breaks readers' stars and lamps on every new entry. Run node tools/rate-ids.mjs to fix.
test('RID-01: api/_lib/rate-ids.json matches the catalogue', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const open = loadStacks(root);
  const want = rateIds(loadCatalog(root, open), open);
  const have = JSON.parse(readFileSync(new URL('../api/_lib/rate-ids.json', import.meta.url), 'utf8'));
  const missing = want.rate.filter((id) => !have.rate.includes(id)).concat(want.people.filter((p) => !have.people.includes(p)));
  assert.deepEqual(missing, [], 'run node tools/rate-ids.mjs');
});

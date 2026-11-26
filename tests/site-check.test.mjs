import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

test('link checks distinguish real anchors from data attributes and resolve relative links from nested pages', () => {
  const root = mkdtempSync(join(tmpdir(), 'coldlib-links-'));
  mkdirSync(join(root, 'room'));
  writeFileSync(join(root, 'index.html'), '<a href="/room/work-index#mark">Read</a>');
  writeFileSync(join(root, 'room/image.svg'), '<svg/>');
  const page = join(root, 'room/work-index.html');
  const check = () => spawnSync(process.execPath, ['tools/check-site.mjs', root], { encoding: 'utf8' });
  writeFileSync(page, '<p data-id="mark"><img src="image.svg" alt=""></p>');
  const first = check();
  assert.equal(first.status, 1);
  assert.match(first.stderr, /missing anchor \/room\/work-index#mark/);
  writeFileSync(page, '<p id="mark"><img src="image.svg" alt=""></p>');
  const next = check();
  assert.equal(next.status, 0, next.stderr);
});

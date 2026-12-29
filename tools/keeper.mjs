#!/usr/bin/env node
// The keeper's desk over the wire: the same commands as tools/cores.mjs, without the database address.
//   node tools/keeper.mjs [list] | show <id> | open <id> <head> | back <id> | hide <id> | unhide <id> | drop <id> | offers | stats
// Signs with ~/.ssh/id_ed25519 (or CL_KEEPER_KEY=<file>), whose fingerprint must be in api/_lib/keepers.json. Pictures: open the page itself.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const cmd = process.argv.slice(2).length ? process.argv.slice(2) : ['list'], at = new Date().toISOString(), dir = mkdtempSync(join(tmpdir(), 'cl-keeper-')), file = join(dir, 'm');
writeFileSync(file, `${at}\n${JSON.stringify(cmd)}`);
execFileSync('ssh-keygen', ['-Y', 'sign', '-f', process.env.CL_KEEPER_KEY || join(homedir(), '.ssh/id_ed25519'), '-n', 'coldlibrary-keeper', file], { stdio: ['ignore', 'ignore', 'pipe'] });
const sig = readFileSync(file + '.sig', 'utf8'); rmSync(dir, { recursive: true });
const r = await fetch((process.env.CL_SITE || 'https://coldlibrary.com') + '/api/keeper', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ at, cmd, sig }) });
process.stdout.write(await r.text()); if (!r.ok) process.exitCode = 1;

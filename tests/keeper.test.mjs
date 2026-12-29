// The keeper's desk over the wire (api/keeper.js): only a command signed with an allowed key is heard, and only while it is fresh.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { harness } from './offline.mjs';

const field = (b) => { const l = Buffer.alloc(4); l.writeUInt32BE(Buffer.from(b).length); return Buffer.concat([l, Buffer.from(b)]); };
function keeper() { // what ssh-keygen -Y sign writes, made here
  const { publicKey, privateKey } = generateKeyPairSync('ed25519'), raw = Buffer.from(publicKey.export({ format: 'jwk' }).x, 'base64url'), pub = Buffer.concat([field('ssh-ed25519'), field(raw)]);
  const print = 'SHA256:' + createHash('sha256').update(pub).digest('base64').replace(/=+$/, '');
  const armour = (text, ns = 'coldlibrary-keeper') => {
    const said = Buffer.concat([Buffer.from('SSHSIG'), field(ns), field(''), field('sha512'), field(createHash('sha512').update(text).digest())]), v = Buffer.alloc(4); v.writeUInt32BE(1);
    return '-----BEGIN SSH SIGNATURE-----\n' + Buffer.concat([Buffer.from('SSHSIG'), v, field(pub), field(ns), field(''), field('sha512'), field(Buffer.concat([field('ssh-ed25519'), field(sign(null, said, privateKey))]))]).toString('base64') + '\n-----END SSH SIGNATURE-----\n';
  };
  return { print, armour };
}

test('a command is heard only with the right key, the right words and the right name', async () => {
  const h = await harness({ CL_CORES_MEMORY: '1', DATABASE_URL: '' }, { './_lib/keepers.json': [] }), { signedBy, message } = await h.load('api/keeper.js'), a = keeper(), b = keeper(), m = message('2026-12-30T00:00:00Z', ['list']);
  assert.equal(signedBy(m, a.armour(m), [a.print]), true);
  assert.equal(signedBy(m, b.armour(m), [a.print]), false); // another key
  assert.equal(signedBy(message('2026-12-30T00:00:00Z', ['hide', 'abcdefg']), a.armour(m), [a.print]), false); // other words
  assert.equal(signedBy(m, a.armour(m, 'git'), [a.print]), false); // signed for something else
  assert.equal(signedBy(m, a.armour(m), []), false);
  for (const junk of ['', 'x', '-----BEGIN SSH SIGNATURE-----\nU1NIU0lH\n-----END SSH SIGNATURE-----', null, 7]) assert.equal(signedBy(m, junk, [a.print]), false);
});

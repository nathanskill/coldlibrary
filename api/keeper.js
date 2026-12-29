// POST /api/keeper  { at, cmd: ['list'] | ['show', id] | ['open', id, head] | …, sig }  → text
// The keeper's desk (tools/cores.mjs) from outside: the database address never leaves the host, so a person here reads and answers through
// this instead. There is no password. A command is signed on the keeper's own machine with the key it already has for its servers
// (`ssh-keygen -Y sign`, namespace coldlibrary-keeper); the library knows only the fingerprint of that key (api/_lib/keepers.json).
import { createHash, createPublicKey, timingSafeEqual, verify } from 'node:crypto';
import { createRequire } from 'node:module';
import { send, readJson } from './_lib/util.js';
import { entryLimit } from './_lib/entry.js';
import { coresStore } from './_lib/cores-store.js';
import { desk } from '../tools/cores.mjs';

const require = createRequire(import.meta.url); // in two steps: the host only packs files it sees a plain require() of
const KEEPERS = require('./_lib/keepers.json');
const NAMESPACE = 'coldlibrary-keeper', MINUTES = 5;
export const message = (at, cmd) => `${at}\n${JSON.stringify(cmd)}`;

// An SSH signature (OpenSSH PROTOCOL.sshsig): "SSHSIG", version, public key, namespace, reserved, hash name, signature; every field after its length.
export function signedBy(text, armour, allowed = KEEPERS) {
  try {
    const raw = Buffer.from(String(armour).replace(/-----[^-]+-----|\s/g, ''), 'base64'); if (raw.subarray(0, 6).toString() !== 'SSHSIG' || raw.readUInt32BE(6) !== 1) return false;
    const take = (b, at) => { const n = b.readUInt32BE(at); if (at + 4 + n > b.length) throw new Error('short'); return [b.subarray(at + 4, at + 4 + n), at + 4 + n]; }, field = (b) => { const l = Buffer.alloc(4); l.writeUInt32BE(b.length); return Buffer.concat([l, b]); };
    let at = 10, pub, ns, reserved, hash, sig; [pub, at] = take(raw, at); [ns, at] = take(raw, at); [reserved, at] = take(raw, at); [hash, at] = take(raw, at); [sig, at] = take(raw, at);
    if (ns.toString() !== NAMESPACE || !['sha512', 'sha256'].includes(hash.toString())) return false;
    const [kind, k1] = take(pub, 0), [key] = take(pub, k1), [sigKind, s1] = take(sig, 0), [bytes] = take(sig, s1); if (kind.toString() !== 'ssh-ed25519' || sigKind.toString() !== 'ssh-ed25519' || key.length !== 32 || bytes.length !== 64) return false;
    const print = Buffer.from('SHA256:' + createHash('sha256').update(pub).digest('base64').replace(/=+$/, '')); if (!allowed.some((f) => { const g = Buffer.from(f); return g.length === print.length && timingSafeEqual(g, print); })) return false;
    const said = Buffer.concat([Buffer.from('SSHSIG'), field(ns), field(reserved), field(hash), field(createHash(hash.toString()).update(text).digest())]);
    return verify(null, said, createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: key.toString('base64url') }, format: 'jwk' }), bytes);
  } catch { return false; }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 404, { message: 'not here' });
  if (!entryLimit(req, res, 'keeper')) return;
  const body = await readJson(req, res); if (!body) return;
  const { at, cmd, sig } = body, fits = Array.isArray(cmd) && cmd.length <= 3 && cmd.every((x) => typeof x === 'string' && x.length < 60);
  if (!fits || typeof at !== 'string' || !(Math.abs(Date.now() - Date.parse(at)) < MINUTES * 60000) || !signedBy(message(at, cmd), sig)) return send(res, 404, { message: 'not here' });
  const said = []; let status = 200;
  try { await desk(coresStore(), cmd[0] === 'show' ? cmd.slice(0, 2) : cmd, (s) => said.push(s)); } catch (e) { status = /^(usage|there is|its owner|something|it is)/.test(e.message) ? 409 : 503; said.push(status === 409 ? e.message : 'the desk is closed for a moment'); if (status === 503) console.error('keeper: ' + (e.code || e.name)); }
  res.statusCode = status; res.setHeader('content-type', 'text/plain; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.setHeader('x-robots-tag', 'noindex'); res.end(said.join('\n') + '\n');
}

// Shared helpers for the demo store's test sign-in. Nothing here is a real account system.
const crypto = require('node:crypto');
const same = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};
const readBody = (req) => new Promise((resolve) => {
  if (req.body && typeof req.body === 'object') return resolve(req.body);
  if (typeof req.body === 'string') return resolve(Object.fromEntries(new URLSearchParams(req.body)));
  let text = '';
  req.on('data', (c) => { if (text.length < 4096) text += c; });
  req.on('end', () => resolve(Object.fromEntries(new URLSearchParams(text))));
  req.on('error', () => resolve({}));
});
const go = (res, to, cookies) => {
  res.statusCode = 303;
  res.setHeader('Location', to);
  res.setHeader('Cache-Control', 'no-store');
  if (cookies) res.setHeader('Set-Cookie', cookies);
  res.end();
};
// One-time codes: RFC 6238 (SHA-1, 6 digits, 30 seconds), from a base32 secret.
const base32 = (text) => {
  const clean = String(text).toUpperCase().replace(/[\s=-]/g, '');
  if (!/^[A-Z2-7]{16,128}$/.test(clean)) return null;
  let bits = '';
  for (const ch of clean) bits += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(ch).toString(2).padStart(5, '0');
  return Buffer.from(bits.slice(0, bits.length - bits.length % 8).match(/.{8}/g).map((b) => parseInt(b, 2)));
};
const codeAt = (key, step) => {
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac('sha1', key).update(counter).digest(), o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, '0');
};
const codeOk = (secret, code, now = Date.now()) => {
  const key = base32(secret);
  if (!key || typeof code !== 'string' || !/^\d{6}$/.test(code.trim())) return false;
  const step = Math.floor(now / 30000);
  return [step - 1, step, step + 1].map((s) => same(codeAt(key, s), code.trim())).some(Boolean);
};
// "Password accepted, code still needed": a signed marker that lasts five minutes and cannot be made without the server's settings.
const pendingKey = () => crypto.createHash('sha256').update('juniper-pending\n' + process.env.JUNIPER_TEST_PASSWORD + '\n' + process.env.JUNIPER_TEST_TOTP_SECRET).digest();
const pendingMake = (now = Date.now()) => {
  const until = String(now + 300000);
  return until + '.' + crypto.createHmac('sha256', pendingKey()).update(until).digest('hex');
};
const pendingOk = (value, now = Date.now()) => {
  const [until, mac] = String(value || '').split('.');
  if (!/^\d{13}$/.test(until || '') || !mac || Number(until) < now) return false;
  return same(crypto.createHmac('sha256', pendingKey()).update(until).digest('hex'), mac);
};
const cookie = (req, name) => {
  const hit = String(req.headers.cookie || '').split('; ').find((c) => c.indexOf(name + '=') === 0);
  return hit ? hit.slice(name.length + 1) : '';
};
const SIGNED_IN = 'juniper_user=Sample%20Shopper; Path=/; SameSite=Lax; Secure; Max-Age=3600';
module.exports = { same, readBody, go, codeOk, pendingMake, pendingOk, cookie, SIGNED_IN };

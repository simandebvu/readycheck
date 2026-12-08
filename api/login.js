// Test sign-in for the fictional demo shopper. The one accepted account comes from the deployment's
// environment (JUNIPER_TEST_USER / JUNIPER_TEST_PASSWORD); with either unset, every attempt is refused.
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
module.exports = async (req, res) => {
  const go = (to, cookie) => {
    res.statusCode = 303;
    res.setHeader('Location', to);
    res.setHeader('Cache-Control', 'no-store');
    if (cookie) res.setHeader('Set-Cookie', cookie);
    res.end();
  };
  if (req.method !== 'POST') return go('/login.html');
  const user = process.env.JUNIPER_TEST_USER, password = process.env.JUNIPER_TEST_PASSWORD;
  const body = await readBody(req);
  const ok = Boolean(user) && Boolean(password) && typeof body.email === 'string' && typeof body.password === 'string'
    && same(body.email.trim().toLowerCase(), user.trim().toLowerCase()) & same(body.password, password);
  if (!ok) return go('/login.html?error=1');
  return go('/', 'juniper_user=Sample%20Shopper; Path=/; SameSite=Lax; Secure; Max-Age=3600');
};

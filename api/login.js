// Test sign-in for the fictional demo shopper. The one accepted account comes from the deployment's
// environment (JUNIPER_TEST_USER / JUNIPER_TEST_PASSWORD); with either unset, every attempt is refused.
// When JUNIPER_TEST_TOTP_SECRET is also set, a correct password is not enough: a one-time code is asked for next.
const { same, readBody, go, pendingMake, SIGNED_IN } = require('./_auth.js');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return go(res, '/login.html');
  const user = process.env.JUNIPER_TEST_USER, password = process.env.JUNIPER_TEST_PASSWORD;
  const body = await readBody(req);
  const ok = Boolean(user) && Boolean(password) && typeof body.email === 'string' && typeof body.password === 'string'
    && same(body.email.trim().toLowerCase(), user.trim().toLowerCase()) & same(body.password, password);
  if (!ok) return go(res, '/login.html?error=1');
  if (process.env.JUNIPER_TEST_TOTP_SECRET) return go(res, '/otp.html', 'juniper_pending=' + pendingMake() + '; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=300');
  return go(res, '/', SIGNED_IN);
};

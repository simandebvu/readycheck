// Second step of the test sign-in: the six-digit one-time code. Only reachable after a correct password.
const { readBody, go, codeOk, pendingOk, cookie, SIGNED_IN } = require('./_auth.js');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return go(res, '/login.html');
  const secret = process.env.JUNIPER_TEST_TOTP_SECRET;
  if (!secret || !process.env.JUNIPER_TEST_PASSWORD || !pendingOk(cookie(req, 'juniper_pending'))) return go(res, '/login.html?error=1');
  const body = await readBody(req);
  if (!codeOk(secret, body.code)) return go(res, '/otp.html?error=1');
  return go(res, '/', [SIGNED_IN, 'juniper_pending=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0']);
};

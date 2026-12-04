import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'cln-app-test-'));
process.env.APP_LOG_FILE = join(dir, 'app.log');
process.env.APP_CONFIG_FILE = join(dir, 'config.json');
const { AuthController } = await import('../dist/controllers/auth.js');
const { hashPassword, createSessionToken } = await import('../dist/shared/utils.js');

const controller = new AuthController();

function fakeResponse() {
  const res = { statusCode: 200, body: undefined, cookies: {}, cleared: [] };
  res.status = code => { res.statusCode = code; return res; };
  res.json = body => { res.body = body; return res; };
  res.send = body => { res.body = body; return res; };
  res.cookie = (name, value) => { res.cookies[name] = value; return res; };
  res.clearCookie = name => { res.cleared.push(name); return res; };
  return res;
}

async function call(handler, { body = {}, cookies = {}, hostname = 'localhost', forwardedHost } = {}) {
  const res = fakeResponse();
  const req = { body, cookies, headers: { host: hostname }, hostname: forwardedHost || hostname, originalUrl: '/test' };
  await handler(req, res, () => {});
  return res;
}

function writeConfig(password) {
  writeFileSync(process.env.APP_CONFIG_FILE, JSON.stringify({ unit: 'SATS', fiatUnit: 'USD', appMode: 'DARK', password }));
}

test('login accepts the right password only and issues a session cookie', async () => {
  writeConfig(await hashPassword('secret-one'));
  const bad = await call(controller.userLogin, { body: { password: 'nope' } });
  assert.equal(bad.statusCode, 401);
  assert.equal(bad.cookies.token, undefined);

  const missing = await call(controller.userLogin, { body: {} });
  assert.equal(missing.statusCode, 400);

  const good = await call(controller.userLogin, { body: { password: 'secret-one' } });
  assert.equal(good.statusCode, 201);
  assert.ok(good.cookies.token);
});

test('a legacy plaintext password is upgraded on first login', async () => {
  writeConfig('plain-legacy');
  const res = await call(controller.userLogin, { body: { password: 'plain-legacy' } });
  assert.equal(res.statusCode, 201);
  assert.match(JSON.parse(readFileSync(process.env.APP_CONFIG_FILE, 'utf8')).password, /^scrypt\$/);
});

test('reset needs a session and the current password once one is set', async () => {
  writeConfig(await hashPassword('secret-one'));
  const noSession = await call(controller.resetPassword, { body: { isValid: false, newPassword: 'attacker-choice' } });
  assert.equal(noSession.statusCode, 401);

  const session = createSessionToken();
  const wrongCurrent = await call(controller.resetPassword, {
    body: { currPassword: 'wrong', newPassword: 'secret-two' },
    cookies: { token: session },
  });
  assert.equal(wrongCurrent.statusCode, 401);

  const ok = await call(controller.resetPassword, {
    body: { currPassword: 'secret-one', newPassword: 'secret-two' },
    cookies: { token: session },
  });
  assert.equal(ok.statusCode, 201);
  assert.ok(ok.cookies.token);

  const stale = await call(controller.isUserAuthenticated, { body: { returnResponse: true }, cookies: { token: session } });
  assert.equal(stale.body.isAuthenticated, false);
  const fresh = await call(controller.isUserAuthenticated, { body: { returnResponse: true }, cookies: { token: ok.cookies.token } });
  assert.equal(fresh.body.isAuthenticated, true);
});

test('first-run reset sets a password when none exists', async () => {
  writeConfig('');
  const res = await call(controller.resetPassword, { body: { newPassword: 'first-password' } });
  assert.equal(res.statusCode, 201);
  assert.match(JSON.parse(readFileSync(process.env.APP_CONFIG_FILE, 'utf8')).password, /^scrypt\$/);
});

test('first-run reset is accepted only from the server address', async () => {
  for (const hostname of ['evil.example.com', 'node.tailnet.ts.net']) {
    writeConfig('');
    const res = await call(controller.resetPassword, { body: { newPassword: 'first-password' }, hostname });
    assert.equal(res.statusCode, 403, hostname);
    assert.equal(JSON.parse(readFileSync(process.env.APP_CONFIG_FILE, 'utf8')).password, '');
  }
  writeConfig('');
  const forwarded = await call(controller.resetPassword, { body: { newPassword: 'first-password' }, hostname: 'evil.example.com:2103', forwardedHost: 'localhost' });
  assert.equal(forwarded.statusCode, 403);
  assert.equal(JSON.parse(readFileSync(process.env.APP_CONFIG_FILE, 'utf8')).password, '');
  for (const hostname of ['127.0.0.1', '127.0.0.1:2103', '[::1]', '[::1]:2103', '192.168.1.20', 'umbrel.local', 'umbrel.local:2103', 'abc.onion', process.env.APP_HOST || 'localhost']) {
    writeConfig('');
    const res = await call(controller.resetPassword, { body: { newPassword: 'first-password' }, hostname });
    assert.equal(res.statusCode, 201, hostname);
  }
  writeConfig(await hashPassword('secret-one'));
  const token = createSessionToken();
  const res = await call(controller.resetPassword, { body: { currPassword: 'secret-one', newPassword: 'secret-two' }, cookies: { token }, hostname: 'evil.example.com' });
  assert.equal(res.statusCode, 201);
});

test('logout revokes the session it was called with', async () => {
  writeConfig(await hashPassword('secret-one'));
  const login = await call(controller.userLogin, { body: { password: 'secret-one' } });
  const token = login.cookies.token;
  const out = await call(controller.userLogout, { cookies: { token } });
  assert.equal(out.statusCode, 201);
  assert.deepEqual(out.cleared, ['token']);
  const after = await call(controller.isUserAuthenticated, { body: { returnResponse: true }, cookies: { token } });
  assert.equal(after.body.isAuthenticated, false);
});

test('a login that overlaps a password change is refused', async () => {
  const changed = await hashPassword('secret-two');
  for (const stored of [await hashPassword('secret-one'), 'secret-one']) {
    writeConfig(stored);
    const pending = call(controller.userLogin, { body: { password: 'secret-one' } });
    writeConfig(changed);
    const res = await pending;
    assert.equal(res.statusCode, 401);
    assert.equal(res.cookies.token, undefined);
    assert.equal(JSON.parse(readFileSync(process.env.APP_CONFIG_FILE, 'utf8')).password, changed);
  }
});

test('a reset that overlaps another password change is refused', async () => {
  const changed = await hashPassword('secret-two');
  writeConfig(await hashPassword('secret-one'));
  const token = createSessionToken();
  const pending = call(controller.resetPassword, { body: { currPassword: 'secret-one', newPassword: 'secret-three' }, cookies: { token } });
  writeConfig(changed);
  const res = await pending;
  assert.equal(res.statusCode, 409);
  assert.equal(res.cookies.token, undefined);
  assert.equal(JSON.parse(readFileSync(process.env.APP_CONFIG_FILE, 'utf8')).password, changed);
});

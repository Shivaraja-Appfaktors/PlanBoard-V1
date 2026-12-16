import { Given, When, Then, BeforeAll, AfterAll, setDefaultTimeout } from '@cucumber/cucumber';
import { spawn, type ChildProcess } from 'node:child_process';
import { strict as assert } from 'node:assert';
import { resolve } from 'node:path';

setDefaultTimeout(60 * 1000);

const TEST_PORT = 7158;
const BASE_URL = `http://localhost:${TEST_PORT}`;

let serverProcess: ChildProcess | null = null;
let authStatus = 0;
let authBody: any = {};
let currentEmail = '';
let currentPassword = '';
let currentToken = '';

async function waitForServer(retries = 40): Promise<void> {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(`${BASE_URL}/health`);
      if (res.status === 200 || res.status === 503) return;
    } catch {
      // not up yet
    }
    await new Promise<void>((r) => setTimeout(r, 500));
  }
  throw new Error(`Backend did not start on port ${TEST_PORT}`);
}

BeforeAll(async function () {
  const appEntry = resolve(process.cwd(), 'dist/main.js');
  serverProcess = spawn('node', [appEntry], {
    env: {
      ...process.env,
      PORT: String(TEST_PORT),
      MOCK_INFRA: '1',
      DATABASE_URL: 'postgresql://mock:mock@localhost:5432/mockdb',
      JWT_SECRET: 'test-secret-tsk02v69',
      JWT_ISSUER: 'test-issuer',
      JWT_AUDIENCE: 'test-audience',
      JWT_ACCESS_TTL_SECONDS: '3600',
      CORS_ALLOWED_ORIGINS: '',
    },
    stdio: 'pipe',
  });
  serverProcess.stdout?.on('data', () => {});
  serverProcess.stderr?.on('data', () => {});
  await waitForServer();
});

AfterAll(async function () {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
    serverProcess = null;
  }
});

// ── Scenario 1 ────────────────────────────────────────────────────────────────

Given('an active user with email alice@example.com and password test-password', function () {
  currentEmail = 'alice@example.com';
  currentPassword = 'test-password';
});

When('POST \\/sign-in is invoked with those credentials', async function () {
  const res = await fetch(`${BASE_URL}/sign-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: currentEmail, password: currentPassword }),
  });
  authStatus = res.status;
  try { authBody = await res.json(); } catch { authBody = {}; }
});

Then('the auth endpoint returns 200 with a token and userId', function () {
  assert.equal(authStatus, 200, `Expected 200 got ${authStatus}: ${JSON.stringify(authBody)}`);
  assert.ok(authBody.token, `Expected token in body, got: ${JSON.stringify(authBody)}`);
  assert.ok(authBody.userId, `Expected userId in body, got: ${JSON.stringify(authBody)}`);
  currentToken = authBody.token;
});

// ── Scenario 2 ────────────────────────────────────────────────────────────────

Given('an active user with email alice@example.com', function () {
  currentEmail = 'alice@example.com';
  currentPassword = 'wrong-password';
});

When('POST \\/sign-in is invoked with an incorrect password', async function () {
  const res = await fetch(`${BASE_URL}/sign-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: currentEmail, password: currentPassword }),
  });
  authStatus = res.status;
  try { authBody = await res.json(); } catch { authBody = {}; }
});

Then('the auth endpoint returns 401', function () {
  assert.equal(authStatus, 401, `Expected 401 got ${authStatus}: ${JSON.stringify(authBody)}`);
});

// ── Scenario 3 ────────────────────────────────────────────────────────────────

Given('a deactivated user with email inactive@example.com and password inactive-password', function () {
  currentEmail = 'inactive@example.com';
  currentPassword = 'inactive-password';
});

// reuses "POST /sign-in is invoked with those credentials" from Scenario 1

Then('the auth endpoint returns 403', function () {
  assert.equal(authStatus, 403, `Expected 403 got ${authStatus}: ${JSON.stringify(authBody)}`);
});

// ── Scenario 4 ────────────────────────────────────────────────────────────────

Given('a sign-in request with no email field', function () {
  currentEmail = '';
  currentPassword = 'any-password';
});

When('POST \\/sign-in is invoked with that payload', async function () {
  const res = await fetch(`${BASE_URL}/sign-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: currentPassword }),
  });
  authStatus = res.status;
  try { authBody = await res.json(); } catch { authBody = {}; }
});

Then('the auth endpoint returns 400', function () {
  assert.equal(authStatus, 400, `Expected 400 got ${authStatus}: ${JSON.stringify(authBody)}`);
});

// ── Scenario 5 ────────────────────────────────────────────────────────────────

Given('a signed-in user with a valid session token', async function () {
  const res = await fetch(`${BASE_URL}/sign-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'alice@example.com', password: 'test-password' }),
  });
  const data = await res.json() as { token: string };
  currentToken = data.token;
});

When('POST \\/sign-out is invoked with that token', async function () {
  const res = await fetch(`${BASE_URL}/sign-out`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${currentToken}` },
  });
  authStatus = res.status;
  authBody = {};
});

Then('the auth endpoint returns 204', function () {
  assert.equal(authStatus, 204, `Expected 204 got ${authStatus}`);
});

Then('GET \\/me with the revoked token returns 401', async function () {
  const res = await fetch(`${BASE_URL}/me`, {
    headers: { Authorization: `Bearer ${currentToken}` },
  });
  assert.equal(res.status, 401, `Expected 401 got ${res.status}`);
});

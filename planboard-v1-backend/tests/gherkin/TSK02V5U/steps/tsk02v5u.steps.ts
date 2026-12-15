import { Given, When, Then, BeforeAll, AfterAll } from '@cucumber/cucumber';
import { spawn, type ChildProcess } from 'node:child_process';
import { strict as assert } from 'node:assert';
import { createHmac } from 'node:crypto';
import { resolve } from 'node:path';

const TEST_PORT = 7156;
const TEST_JWT_SECRET = 'test-secret-tsk02v5u';
const TEST_JWT_ISSUER = 'test-issuer';
const TEST_JWT_AUDIENCE = 'test-audience';
const BASE_URL = `http://localhost:${TEST_PORT}`;

let serverProcess: ChildProcess | null = null;
let lastStatus = 0;
let lastHeaders: Record<string, string> = {};
let lastBody = '';

function makeJwt(
  payload: Record<string, unknown>,
  secret: string,
  issuer: string,
  audience: string,
): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const claims = Buffer.from(
    JSON.stringify({
      ...payload,
      iss: issuer,
      aud: audience,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  ).toString('base64url');
  const toSign = `${header}.${claims}`;
  const sig = createHmac('sha256', secret).update(toSign).digest().toString('base64url');
  return `${toSign}.${sig}`;
}

async function waitForServer(retries = 20): Promise<void> {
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
      JWT_SECRET: TEST_JWT_SECRET,
      JWT_ISSUER: TEST_JWT_ISSUER,
      JWT_AUDIENCE: TEST_JWT_AUDIENCE,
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

Given('the backend service is running with MOCK_INFRA enabled', async function () {
  const res = await fetch(`${BASE_URL}/health`);
  assert.equal(res.status, 200, `Service should be running, got ${res.status}`);
});

When('a GET request is made to \\/health', async function () {
  const res = await fetch(`${BASE_URL}/health`);
  lastStatus = res.status;
  lastBody = await res.text();
  lastHeaders = {};
  res.headers.forEach((v, k) => {
    lastHeaders[k.toLowerCase()] = v;
  });
});

When('a GET request is made to \\/probe without an Authorization header', async function () {
  const res = await fetch(`${BASE_URL}/probe`);
  lastStatus = res.status;
  lastBody = await res.text();
  lastHeaders = {};
  res.headers.forEach((v, k) => {
    lastHeaders[k.toLowerCase()] = v;
  });
});

When('a GET request is made to \\/probe with a valid Bearer JWT', async function () {
  const token = makeJwt(
    { sub: 'user-1', jti: 'jti-tsk02v5u-probe' },
    TEST_JWT_SECRET,
    TEST_JWT_ISSUER,
    TEST_JWT_AUDIENCE,
  );
  const res = await fetch(`${BASE_URL}/probe`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  lastStatus = res.status;
  lastBody = await res.text();
  lastHeaders = {};
  res.headers.forEach((v, k) => {
    lastHeaders[k.toLowerCase()] = v;
  });
});

When('a GET request to \\/health includes Origin header {string}', async function (origin: string) {
  const res = await fetch(`${BASE_URL}/health`, {
    headers: { Origin: origin },
  });
  lastStatus = res.status;
  lastBody = await res.text();
  lastHeaders = {};
  res.headers.forEach((v, k) => {
    lastHeaders[k.toLowerCase()] = v;
  });
});

Then('the response status is {int}', function (expected: number) {
  assert.equal(lastStatus, expected, `Expected ${expected}, got ${lastStatus}`);
});

Then('the response body contains status ok', function () {
  const parsed = JSON.parse(lastBody) as { status: string };
  assert.equal(parsed.status, 'ok', `Expected status "ok" in body, got ${lastBody}`);
});

Then('the response includes Access-Control-Allow-Origin {string}', function (expected: string) {
  const actual = lastHeaders['access-control-allow-origin'];
  assert.equal(actual, expected, `Expected ACAO "${expected}", got "${actual}"`);
});

Then('the response includes Access-Control-Allow-Credentials {string}', function (expected: string) {
  const actual = lastHeaders['access-control-allow-credentials'];
  assert.equal(actual, expected, `Expected ACAC "${expected}", got "${actual}"`);
});

Then('the response does not include an Access-Control-Allow-Origin header', function () {
  const actual = lastHeaders['access-control-allow-origin'];
  assert.equal(actual, undefined, `Expected no ACAO header, got "${actual}"`);
});

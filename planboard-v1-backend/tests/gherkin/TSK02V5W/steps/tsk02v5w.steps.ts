import { Given, When, Then, BeforeAll, AfterAll, setDefaultTimeout } from '@cucumber/cucumber';
import { spawn, type ChildProcess } from 'node:child_process';
import { strict as assert } from 'node:assert';
import { resolve } from 'node:path';

setDefaultTimeout(60 * 1000);

const TEST_PORT = 7161;
const BASE_URL = `http://localhost:${TEST_PORT}`;

let serverProcess: ChildProcess | null = null;
let responseStatus = 0;
let responseBody: any = {};
let memberToken = '';
let currentPlanId = '';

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

async function signIn(email: string, password: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/sign-in`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json() as { token: string };
  return data.token;
}

const VALID_OWNER_UUID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

async function createPlan(name: string, ownerId: string = VALID_OWNER_UUID): Promise<string> {
  const res = await fetch(`${BASE_URL}/plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ name, ownerId }),
  });
  const data = await res.json() as { planId: string };
  return data.planId;
}

BeforeAll(async function () {
  const appEntry = resolve(process.cwd(), 'dist/main.js');
  serverProcess = spawn('node', [appEntry], {
    env: {
      ...process.env,
      PORT: String(TEST_PORT),
      MOCK_INFRA: '1',
      DATABASE_URL: 'postgresql://mock:mock@localhost:5432/mockdb',
      JWT_SECRET: 'test-secret-tsk02v5w',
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
  memberToken = await signIn('bob@example.com', 'member-password');
});

AfterAll(async function () {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
    serverProcess = null;
  }
});

// ── Scenario 1 ────────────────────────────────────────────────────────────────

Given('an authenticated Team Member for plan operations', function () {
  // memberToken set in BeforeAll via bob@example.com (TEAM_MEMBER)
});

When('POST \\/plans is invoked with name {string} and ownerId {string}', async function (name: string, ownerId: string) {
  const res = await fetch(`${BASE_URL}/plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ name, ownerId }),
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
  if (responseBody.planId) currentPlanId = responseBody.planId;
});

Then('the plans endpoint returns 201 and the plan has status {string}', function (status: string) {
  assert.equal(responseStatus, 201, `Expected 201 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
  assert.equal(responseBody.status, status, `Expected status=${status}, got: ${JSON.stringify(responseBody)}`);
  assert.ok(responseBody.planId, `Expected planId in body: ${JSON.stringify(responseBody)}`);
});

// ── Scenario 2 ────────────────────────────────────────────────────────────────

When('POST \\/plans is invoked with a missing name field', async function () {
  const res = await fetch(`${BASE_URL}/plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ ownerId: VALID_OWNER_UUID }),
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the plans endpoint returns 400', function () {
  assert.equal(responseStatus, 400, `Expected 400 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
});

// ── Scenario 3 ────────────────────────────────────────────────────────────────

Given('an existing active plan named {string}', async function (name: string) {
  currentPlanId = await createPlan(name);
});

When('PATCH \\/plans\\/:id is invoked with updated name {string}', async function (name: string) {
  const res = await fetch(`${BASE_URL}/plans/${currentPlanId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ name }),
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the plans endpoint returns 200 with name {string}', function (name: string) {
  assert.equal(responseStatus, 200, `Expected 200 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
  assert.equal(responseBody.name, name, `Expected name=${name}, got: ${JSON.stringify(responseBody)}`);
});

// ── Scenario 4 ────────────────────────────────────────────────────────────────

Given('an existing plan that is already archived', async function () {
  currentPlanId = await createPlan('Plan For Archive Test');
  await fetch(`${BASE_URL}/plans/${currentPlanId}/archive`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${memberToken}` },
  });
});

Then('the plans endpoint returns 409', function () {
  assert.equal(responseStatus, 409, `Expected 409 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
});

// ── Scenario 5 ────────────────────────────────────────────────────────────────

When('POST \\/plans\\/:id\\/archive is invoked the first time', async function () {
  const res = await fetch(`${BASE_URL}/plans/${currentPlanId}/archive`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the plans endpoint returns 200', function () {
  assert.equal(responseStatus, 200, `Expected 200 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
});

Then('POST \\/plans\\/:id\\/archive invoked a second time returns 409', async function () {
  const res = await fetch(`${BASE_URL}/plans/${currentPlanId}/archive`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  assert.equal(res.status, 409, `Expected 409 on second archive, got ${res.status}`);
});

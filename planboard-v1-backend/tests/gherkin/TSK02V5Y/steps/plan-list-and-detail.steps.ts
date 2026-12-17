import { Given, When, Then, BeforeAll, AfterAll, setDefaultTimeout } from '@cucumber/cucumber';
import { spawn, type ChildProcess } from 'node:child_process';
import { strict as assert } from 'node:assert';
import { resolve } from 'node:path';

setDefaultTimeout(60 * 1000);

const TEST_PORT = 7164;
const BASE_URL = `http://localhost:${TEST_PORT}`;
const VALID_OWNER_UUID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

let serverProcess: ChildProcess | null = null;
let responseStatus = 0;
let responseBody: unknown = {};
let memberToken = '';
let createdPlanId = '';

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

async function createPlan(name: string, token: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ name, ownerId: VALID_OWNER_UUID }),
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
      JWT_SECRET: 'test-secret-tsk02v5y',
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

// ── Scenario 1: List plans returns 200 with active plans ──────────────────────

Given('an authenticated Team Member with plans in their workspace', async function () {
  createdPlanId = await createPlan('Active Plan Alpha', memberToken);
});

When('GET \\/plans is requested with status=Active', async function () {
  const res = await fetch(`${BASE_URL}/plans?status=Active`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the list response status is 200 with only Active plans returned', function () {
  assert.equal(responseStatus, 200, `Expected 200 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
  const body = responseBody as { items: Array<{ status: string }> };
  assert.ok(Array.isArray(body.items), `Expected items array in body: ${JSON.stringify(responseBody)}`);
  assert.ok(body.items.length > 0, `Expected at least one plan: ${JSON.stringify(responseBody)}`);
  for (const plan of body.items) {
    assert.equal(plan.status, 'Active', `Expected all plans to be Active, got: ${plan.status}`);
  }
});

// ── Scenario 2: Get plan by ID returns 200 ────────────────────────────────────

Given('an existing plan in the Team Member workspace', async function () {
  createdPlanId = await createPlan('Detail Test Plan', memberToken);
});

When('GET \\/plans\\/:id is requested with the existing plan ID', async function () {
  const res = await fetch(`${BASE_URL}/plans/${createdPlanId}`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the detail response status is 200 with the plan details', function () {
  assert.equal(responseStatus, 200, `Expected 200 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
  const body = responseBody as { planId: string; name: string; status: string };
  assert.equal(body.planId, createdPlanId, `Expected planId=${createdPlanId}, got: ${JSON.stringify(responseBody)}`);
  assert.ok(body.name, `Expected name in plan: ${JSON.stringify(responseBody)}`);
  assert.ok(body.status, `Expected status in plan: ${JSON.stringify(responseBody)}`);
});

// ── Scenario 3: Get plan by ID returns 404 for unknown plan ──────────────────

Given('the backend service is running', async function () {
  const res = await fetch(`${BASE_URL}/health`);
  assert.equal(res.status, 200, `Service should be running, got ${res.status}`);
});

When('GET \\/plans\\/:id is requested with an unknown plan ID', async function () {
  const unknownId = '00000000-0000-4000-8000-000000000099';
  const res = await fetch(`${BASE_URL}/plans/${unknownId}`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the detail response status is 404', function () {
  assert.equal(responseStatus, 404, `Expected 404 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
});

// ── Scenario 4 & 5: List plans returns 400 ───────────────────────────────────

Given('an authenticated Team Member in the workspace', function () {
  assert.ok(memberToken, 'memberToken should be set from BeforeAll');
});

When('GET \\/plans is requested with status=InvalidStatus', async function () {
  const res = await fetch(`${BASE_URL}/plans?status=InvalidStatus`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the list response status is 400', function () {
  assert.equal(responseStatus, 400, `Expected 400 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
});

When('GET \\/plans is requested with pageSize=999', async function () {
  const res = await fetch(`${BASE_URL}/plans?pageSize=999`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

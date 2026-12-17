import { Given, When, Then, BeforeAll, AfterAll, setDefaultTimeout } from '@cucumber/cucumber';
import { spawn, type ChildProcess } from 'node:child_process';
import { strict as assert } from 'node:assert';
import { resolve } from 'node:path';

setDefaultTimeout(60 * 1000);

const TEST_PORT = 7167;
const BASE_URL = `http://localhost:${TEST_PORT}`;

// Pre-seeded in ProgressQueriesHandler when MOCK_INFRA=1
const MOCK_PLAN_ID = '00000001-0000-4000-8000-000000000001';
const NONEXISTENT_PLAN_ID = '99999999-9999-4999-9999-999999999999';

let serverProcess: ChildProcess | null = null;
let responseStatus = 0;
let responseBody: any = {};
let memberToken = '';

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

BeforeAll(async function () {
  const appEntry = resolve(process.cwd(), 'dist/main.js');
  serverProcess = spawn('node', [appEntry], {
    env: {
      ...process.env,
      PORT: String(TEST_PORT),
      MOCK_INFRA: '1',
      DATABASE_URL: 'postgresql://mock:mock@localhost:5432/mockdb',
      JWT_SECRET: 'test-secret-tsk02v67',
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

Given('a Team Member authenticated in a workspace with plans containing tasks and milestones', function () {
  // memberToken seeded via signIn in BeforeAll; mock data seeded in ProgressQueriesHandler
});

When('GET \\/progress-dashboard is invoked without a planId', async function () {
  const res = await fetch(`${BASE_URL}/progress-dashboard`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the response is 200 with a plans array containing task and milestone counts', function () {
  assert.equal(responseStatus, 200, `Expected 200 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
  assert.ok(Array.isArray(responseBody.plans), `Expected plans array in body: ${JSON.stringify(responseBody)}`);
  assert.ok(responseBody.plans.length > 0, `Expected at least one plan: ${JSON.stringify(responseBody)}`);
  const plan = responseBody.plans[0];
  assert.ok(typeof plan.taskTotal === 'number', `Expected taskTotal: ${JSON.stringify(plan)}`);
  assert.ok(typeof plan.taskDone === 'number', `Expected taskDone: ${JSON.stringify(plan)}`);
  assert.ok(typeof plan.milestoneTotal === 'number', `Expected milestoneTotal: ${JSON.stringify(plan)}`);
  assert.ok(typeof plan.milestoneDone === 'number', `Expected milestoneDone: ${JSON.stringify(plan)}`);
});

// ── Scenario 2 ────────────────────────────────────────────────────────────────

Given('a Team Member authenticated in a workspace', function () {
  // memberToken seeded in BeforeAll
});

When('GET \\/progress-dashboard is invoked with a planId that does not exist', async function () {
  const res = await fetch(`${BASE_URL}/progress-dashboard?planId=${NONEXISTENT_PLAN_ID}`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the response is 404 Plan not found', function () {
  assert.equal(responseStatus, 404, `Expected 404 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
});

// ── Scenario 3 ────────────────────────────────────────────────────────────────

Given('a Team Member authenticated in a workspace with overdue tasks and milestones', function () {
  // mock data seeded in ProgressQueriesHandler (3 overdue items)
});

When('GET \\/overdue-items is invoked without filters', async function () {
  const res = await fetch(`${BASE_URL}/overdue-items`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the response is 200 with only incomplete items past their due or target date', function () {
  assert.equal(responseStatus, 200, `Expected 200 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
  assert.ok(Array.isArray(responseBody.items), `Expected items array: ${JSON.stringify(responseBody)}`);
  assert.ok(responseBody.items.length > 0, `Expected at least one overdue item: ${JSON.stringify(responseBody)}`);
  assert.ok(typeof responseBody.total === 'number', `Expected total field: ${JSON.stringify(responseBody)}`);
  for (const item of responseBody.items) {
    assert.notEqual(item.status, 'Done', `Done item should be excluded: ${JSON.stringify(item)}`);
    assert.notEqual(item.status, 'Completed', `Completed item should be excluded: ${JSON.stringify(item)}`);
  }
});

// ── Scenario 4 ────────────────────────────────────────────────────────────────

Given('a Team Member authenticated in a workspace with multiple overdue items', function () {
  // mock data seeded in ProgressQueriesHandler (3 overdue items)
});

When('GET \\/overdue-items is invoked with pageSize 1 and pageNumber 1', async function () {
  const res = await fetch(`${BASE_URL}/overdue-items?pageSize=1&pageNumber=1`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the response is 200 with one item and total reflecting all overdue items', function () {
  assert.equal(responseStatus, 200, `Expected 200 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
  assert.equal(responseBody.items.length, 1, `Expected 1 item with pageSize=1, got ${responseBody.items.length}: ${JSON.stringify(responseBody)}`);
  assert.ok(responseBody.total > 1, `Expected total > 1 to show there are more items, got ${responseBody.total}: ${JSON.stringify(responseBody)}`);
  assert.equal(responseBody.pageNumber, 1, `Expected pageNumber=1: ${JSON.stringify(responseBody)}`);
  assert.equal(responseBody.pageSize, 1, `Expected pageSize=1: ${JSON.stringify(responseBody)}`);
});

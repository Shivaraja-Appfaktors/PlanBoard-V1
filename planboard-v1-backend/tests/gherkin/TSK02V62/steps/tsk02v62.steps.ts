import { Given, When, Then, BeforeAll, AfterAll, setDefaultTimeout } from '@cucumber/cucumber';
import { spawn, type ChildProcess } from 'node:child_process';
import { strict as assert } from 'node:assert';
import { resolve } from 'node:path';

setDefaultTimeout(60 * 1000);

const TEST_PORT = 7162;
const BASE_URL = `http://localhost:${TEST_PORT}`;

// Pre-seeded in MilestoneRepositoryImpl/TaskRepositoryImpl when MOCK_INFRA=1
const BLOCKER_MILESTONE_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

let serverProcess: ChildProcess | null = null;
let responseStatus = 0;
let responseBody: any = {};
let memberToken = '';
let currentPlanId = '';
let currentMilestoneId = '';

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

async function createPlan(name: string): Promise<string> {
  const res = await fetch(`${BASE_URL}/plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ name, ownerId: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11' }),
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
      JWT_SECRET: 'test-secret-tsk02v62',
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
  currentPlanId = await createPlan('Milestone Test Plan');
});

AfterAll(async function () {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
    serverProcess = null;
  }
});

// ── Scenario 1 ────────────────────────────────────────────────────────────────

Given('an authenticated Team Member for milestone operations', function () {
  // memberToken set in BeforeAll via bob@example.com (TEAM_MEMBER)
});

When('POST \\/milestones is invoked with planId, name {string} and targetDate {string}', async function (name: string, targetDate: string) {
  const res = await fetch(`${BASE_URL}/milestones`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ planId: currentPlanId, name, targetDate }),
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
  if (responseBody.milestoneId) currentMilestoneId = responseBody.milestoneId;
});

Then('the milestones endpoint returns 201 with status {string}', function (status: string) {
  assert.equal(responseStatus, 201, `Expected 201 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
  assert.equal(responseBody.status, status, `Expected status=${status}, got: ${JSON.stringify(responseBody)}`);
  assert.ok(responseBody.milestoneId, `Expected milestoneId in body: ${JSON.stringify(responseBody)}`);
});

// ── Scenario 2 ────────────────────────────────────────────────────────────────

When('POST \\/milestones is invoked without a targetDate', async function () {
  const res = await fetch(`${BASE_URL}/milestones`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ planId: currentPlanId, name: 'Missing Date Milestone' }),
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the milestones endpoint returns 400', function () {
  assert.equal(responseStatus, 400, `Expected 400 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
});

// ── Scenario 3 ────────────────────────────────────────────────────────────────

Given('an existing milestone named {string}', async function (name: string) {
  const res = await fetch(`${BASE_URL}/milestones`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ planId: currentPlanId, name, targetDate: '2026-09-30' }),
  });
  const data = await res.json() as { milestoneId: string };
  currentMilestoneId = data.milestoneId;
});

When('PATCH \\/milestones\\/:milestoneId is invoked with name {string}', async function (name: string) {
  const res = await fetch(`${BASE_URL}/milestones/${currentMilestoneId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ name }),
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the milestones endpoint returns 200 with name {string}', function (name: string) {
  assert.equal(responseStatus, 200, `Expected 200 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
  assert.equal(responseBody.name, name, `Expected name=${name}, got: ${JSON.stringify(responseBody)}`);
});

// ── Scenario 4 ────────────────────────────────────────────────────────────────

Given('a milestone has been created', async function () {
  const res = await fetch(`${BASE_URL}/milestones`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ planId: currentPlanId, name: 'Progress Milestone', targetDate: '2026-10-31' }),
  });
  const data = await res.json() as { milestoneId: string };
  currentMilestoneId = data.milestoneId;
});

When('GET \\/milestones\\/:milestoneId is invoked', async function () {
  const res = await fetch(`${BASE_URL}/milestones/${currentMilestoneId}`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the milestones endpoint returns 200 with a progress field', function () {
  assert.equal(responseStatus, 200, `Expected 200 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
  assert.ok(typeof responseBody.progress === 'number', `Expected numeric progress field, got: ${JSON.stringify(responseBody)}`);
});

// ── Scenario 5 ────────────────────────────────────────────────────────────────

Given('a milestone exists with linked tasks that are not Done', function () {
  // Uses the pre-seeded BLOCKER_MILESTONE_ID from MilestoneRepositoryImpl/TaskRepositoryImpl
  currentMilestoneId = BLOCKER_MILESTONE_ID;
});

When('POST \\/milestones\\/:milestoneId\\/completion is invoked for that milestone', async function () {
  const res = await fetch(`${BASE_URL}/milestones/${currentMilestoneId}/completion`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the milestones endpoint returns 409', function () {
  assert.equal(responseStatus, 409, `Expected 409 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
});

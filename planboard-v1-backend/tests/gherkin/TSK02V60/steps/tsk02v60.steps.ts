import { Given, When, Then, BeforeAll, AfterAll, setDefaultTimeout } from '@cucumber/cucumber';
import { spawn, type ChildProcess } from 'node:child_process';
import { strict as assert } from 'node:assert';
import { resolve } from 'node:path';

setDefaultTimeout(60 * 1000);

const TEST_PORT = 7163;
const BASE_URL = `http://localhost:${TEST_PORT}`;

// Pre-seeded in TaskCrudRepositoryImpl.onApplicationBootstrap (MOCK_INFRA=1) — valid UUID v4
const MOCK_PLAN_ID = '00000001-0000-4000-8000-000000000001';
// Cross-plan milestone in TaskCrudRepositoryImpl mock — belongs to a different plan than MOCK_PLAN_ID
const MOCK_CROSS_PLAN_MILESTONE_ID = '00000002-0000-4000-8000-000000000002';
// A userId not seeded in UserRepository mock — guaranteed non-member; valid UUID v4
const NON_MEMBER_USER_ID = '00000009-0000-4000-8000-000000000009';

let serverProcess: ChildProcess | null = null;
let responseStatus = 0;
let responseBody: any = {};
let memberToken = '';
let currentTaskId = '';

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

async function createTask(planId: string, title: string, dueDate?: string): Promise<string> {
  const body: Record<string, unknown> = { planId, title };
  if (dueDate) body['dueDate'] = dueDate;
  const res = await fetch(`${BASE_URL}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify(body),
  });
  const data = await res.json() as { taskId: string };
  return data.taskId;
}

BeforeAll(async function () {
  const appEntry = resolve(process.cwd(), 'dist/main.js');
  serverProcess = spawn('node', [appEntry], {
    env: {
      ...process.env,
      PORT: String(TEST_PORT),
      MOCK_INFRA: '1',
      DATABASE_URL: 'postgresql://mock:mock@localhost:5432/mockdb',
      JWT_SECRET: 'test-secret-tsk02v60',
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

// ── Scenario 1: Create task returns 201 ───────────────────────────────────────

Given('a valid workspace with an existing plan and authentication token', function () {
  // memberToken set in BeforeAll; MOCK_PLAN_ID is seeded in TaskCrudRepositoryImpl mock
});

When('POST \\/tasks is invoked with planId and title', async function () {
  const res = await fetch(`${BASE_URL}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ planId: MOCK_PLAN_ID, title: 'My first task' }),
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
  if (responseBody.taskId) currentTaskId = responseBody.taskId;
});

Then('the tasks endpoint returns 201 and the task has status {string}', function (status: string) {
  assert.equal(responseStatus, 201, `Expected 201 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
  assert.equal(responseBody.status, status, `Expected status=${status}, got: ${JSON.stringify(responseBody)}`);
  assert.ok(responseBody.taskId, `Expected taskId in body: ${JSON.stringify(responseBody)}`);
});

// ── Scenario 2: Link to cross-plan milestone returns 409 ──────────────────────

Given('a task belonging to the workspace plan', async function () {
  currentTaskId = await createTask(MOCK_PLAN_ID, 'Task for milestone test');
});

When('PUT \\/tasks\\/:taskId\\/milestone is invoked with the cross-plan milestone', async function () {
  const res = await fetch(`${BASE_URL}/tasks/${currentTaskId}/milestone`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ milestoneId: MOCK_CROSS_PLAN_MILESTONE_ID }),
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the tasks endpoint returns 409', function () {
  assert.equal(responseStatus, 409, `Expected 409 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
});

// ── Scenario 3: Overdue filter ─────────────────────────────────────────────────

let overdueTaskId = '';
let doneTaskId = '';

Given('two tasks with past due dates where one is In Progress and one is Done', async function () {
  const pastDate = '2020-06-15';
  overdueTaskId = await createTask(MOCK_PLAN_ID, 'Overdue in-progress task', pastDate);
  doneTaskId = await createTask(MOCK_PLAN_ID, 'Done past-due task', pastDate);
  // Change second task status to Done
  await fetch(`${BASE_URL}/tasks/${doneTaskId}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ status: 'Done' }),
  });
  // Change first task to In Progress
  await fetch(`${BASE_URL}/tasks/${overdueTaskId}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ status: 'In Progress' }),
  });
});

When('GET \\/tasks is invoked with overdueOnly=true', async function () {
  const res = await fetch(`${BASE_URL}/tasks?overdueOnly=true&planId=${MOCK_PLAN_ID}`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('only the In Progress task is returned and the Done task is excluded', function () {
  assert.equal(responseStatus, 200, `Expected 200 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
  assert.ok(Array.isArray(responseBody), `Expected array, got: ${JSON.stringify(responseBody)}`);
  const taskIds = responseBody.map((t: any) => t.taskId);
  assert.ok(taskIds.includes(overdueTaskId), `Expected overdueTaskId ${overdueTaskId} in result`);
  assert.ok(!taskIds.includes(doneTaskId), `Expected doneTaskId ${doneTaskId} NOT in result`);
});

// ── Scenario 4: Assign to non-member returns 400 ─────────────────────────────

Given('a task in the workspace', async function () {
  currentTaskId = await createTask(MOCK_PLAN_ID, 'Task for assignee test');
});

When('PUT \\/tasks\\/:taskId\\/assignee is invoked with a non-member userId', async function () {
  const res = await fetch(`${BASE_URL}/tasks/${currentTaskId}/assignee`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${memberToken}` },
    body: JSON.stringify({ assigneeId: NON_MEMBER_USER_ID }),
  });
  responseStatus = res.status;
  try { responseBody = await res.json(); } catch { responseBody = {}; }
});

Then('the tasks endpoint returns 400', function () {
  assert.equal(responseStatus, 400, `Expected 400 got ${responseStatus}: ${JSON.stringify(responseBody)}`);
});

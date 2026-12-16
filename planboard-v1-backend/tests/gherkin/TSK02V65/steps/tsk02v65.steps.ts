import { Given, When, Then, BeforeAll, AfterAll } from '@cucumber/cucumber';
import { spawn, type ChildProcess } from 'node:child_process';
import { strict as assert } from 'node:assert';
import { createHmac, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';

const TEST_PORT = 7157;
const TEST_JWT_SECRET = 'test-secret-tsk02v65';
const TEST_JWT_ISSUER = 'test-issuer';
const TEST_JWT_AUDIENCE = 'test-audience';
const BASE_URL = `http://localhost:${TEST_PORT}`;

let serverProcess: ChildProcess | null = null;
let collabStatus = 0;
let collabBody: any = {};
let currentPlanId = '';
let currentTeamMemberId = '';
let createdShareId = '';
let currentToken = '';

function makeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const claims = Buffer.from(
    JSON.stringify({
      ...payload,
      iss: TEST_JWT_ISSUER,
      aud: TEST_JWT_AUDIENCE,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  ).toString('base64url');
  const toSign = `${header}.${claims}`;
  const sig = createHmac('sha256', TEST_JWT_SECRET).update(toSign).digest().toString('base64url');
  return `${toSign}.${sig}`;
}

async function waitForServer(retries = 30): Promise<void> {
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

// ── Scenario 1 ────────────────────────────────────────────────────────────────

Given('an authenticated Team Member with a valid planId and teamMemberId', function () {
  currentPlanId = randomUUID();
  currentTeamMemberId = randomUUID();
  currentToken = makeJwt({ sub: currentTeamMemberId, role: 'TEAM_MEMBER' });
});

When('POST \\/plan-shares is invoked with the planId and teamMemberId', async function () {
  const res = await fetch(`${BASE_URL}/plan-shares`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${currentToken}` },
    body: JSON.stringify({ planId: currentPlanId, teamMemberId: currentTeamMemberId }),
  });
  collabStatus = res.status;
  try { collabBody = await res.json(); } catch { collabBody = {}; }
});

Then('the collaboration endpoint returns 201 with a planShareId', function () {
  assert.equal(collabStatus, 201, `Expected 201 got ${collabStatus}: ${JSON.stringify(collabBody)}`);
  assert.ok(collabBody.planShareId, `Expected planShareId in body, got: ${JSON.stringify(collabBody)}`);
  createdShareId = collabBody.planShareId;
});

// ── Scenario 2 ────────────────────────────────────────────────────────────────

Given('a plan share already exists for a given planId and teamMemberId', async function () {
  currentPlanId = randomUUID();
  currentTeamMemberId = randomUUID();
  currentToken = makeJwt({ sub: currentTeamMemberId, role: 'TEAM_MEMBER' });
  await fetch(`${BASE_URL}/plan-shares`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${currentToken}` },
    body: JSON.stringify({ planId: currentPlanId, teamMemberId: currentTeamMemberId }),
  });
});

When('POST \\/plan-shares is invoked with the same planId and teamMemberId', async function () {
  const res = await fetch(`${BASE_URL}/plan-shares`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${currentToken}` },
    body: JSON.stringify({ planId: currentPlanId, teamMemberId: currentTeamMemberId }),
  });
  collabStatus = res.status;
  try { collabBody = await res.json(); } catch { collabBody = {}; }
});

Then('the collaboration endpoint returns 409', function () {
  assert.equal(collabStatus, 409, `Expected 409 got ${collabStatus}: ${JSON.stringify(collabBody)}`);
});

// ── Scenario 3 ────────────────────────────────────────────────────────────────

Given('an authenticated Team Member with an active plan share for the target plan', async function () {
  currentPlanId = randomUUID();
  currentTeamMemberId = randomUUID();
  currentToken = makeJwt({ sub: currentTeamMemberId, role: 'TEAM_MEMBER' });
  await fetch(`${BASE_URL}/plan-shares`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${currentToken}` },
    body: JSON.stringify({ planId: currentPlanId, teamMemberId: currentTeamMemberId }),
  });
});

When('POST \\/comments is invoked with a non-empty body targeting that plan', async function () {
  const res = await fetch(`${BASE_URL}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${currentToken}` },
    body: JSON.stringify({
      targetType: 'PLAN',
      targetId: currentPlanId,
      planId: currentPlanId,
      body: 'This is a test comment',
    }),
  });
  collabStatus = res.status;
  try { collabBody = await res.json(); } catch { collabBody = {}; }
});

Then('the collaboration endpoint returns 201 with a commentId', function () {
  assert.equal(collabStatus, 201, `Expected 201 got ${collabStatus}: ${JSON.stringify(collabBody)}`);
  assert.ok(collabBody.commentId, `Expected commentId in body, got: ${JSON.stringify(collabBody)}`);
});

// ── Scenario 4 ────────────────────────────────────────────────────────────────

Given('an authenticated Team Member without a plan share for the target plan', function () {
  currentPlanId = randomUUID();
  currentTeamMemberId = randomUUID();
  currentToken = makeJwt({ sub: currentTeamMemberId, role: 'TEAM_MEMBER' });
});

When('POST \\/comments is invoked with a valid payload', async function () {
  const res = await fetch(`${BASE_URL}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${currentToken}` },
    body: JSON.stringify({
      targetType: 'PLAN',
      targetId: currentPlanId,
      planId: currentPlanId,
      body: 'Unauthorized comment attempt',
    }),
  });
  collabStatus = res.status;
  try { collabBody = await res.json(); } catch { collabBody = {}; }
});

Then('the collaboration endpoint returns 403', function () {
  assert.equal(collabStatus, 403, `Expected 403 got ${collabStatus}: ${JSON.stringify(collabBody)}`);
});

// ── Scenario 5 ────────────────────────────────────────────────────────────────

Given('an existing plan share with a known id', async function () {
  currentPlanId = randomUUID();
  currentTeamMemberId = randomUUID();
  currentToken = makeJwt({ sub: currentTeamMemberId, role: 'TEAM_MEMBER' });
  const res = await fetch(`${BASE_URL}/plan-shares`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${currentToken}` },
    body: JSON.stringify({ planId: currentPlanId, teamMemberId: currentTeamMemberId }),
  });
  const data = await res.json() as { planShareId: string };
  createdShareId = data.planShareId;
});

When('DELETE \\/plan-shares is invoked with that share id', async function () {
  const res = await fetch(`${BASE_URL}/plan-shares/${createdShareId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${currentToken}` },
  });
  collabStatus = res.status;
  collabBody = {};
});

Then('the collaboration endpoint returns 204', function () {
  assert.equal(collabStatus, 204, `Expected 204 got ${collabStatus}`);
});

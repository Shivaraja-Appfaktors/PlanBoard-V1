import { Given, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { Task, TaskStatus } from '../../../../dist/task-and-milestone-tracking/domain/task.aggregate.js';
import { Milestone, MilestoneStatus } from '../../../../dist/task-and-milestone-tracking/domain/milestone.aggregate.js';
import {
  MilestoneCompletionService,
  type TaskRepository,
  type MilestoneRepository,
} from '../../../../dist/task-and-milestone-tracking/domain/milestone-completion.service.js';

// ── shared per-scenario state ─────────────────────────────────────────────────

let _tasks: Task[] = [];
let _milestone: Milestone | null = null;
let _savedMilestone: Milestone | null = null;
let _milestoneRepoSaveCalls = 0;
let _completionError: Error | null = null;
let _linkError: Error | null = null;
let _reassignError: Error | null = null;
let _subjectTask: Task | null = null;

function resetState(): void {
  _tasks = [];
  _milestone = null;
  _savedMilestone = null;
  _milestoneRepoSaveCalls = 0;
  _completionError = null;
  _linkError = null;
  _reassignError = null;
  _subjectTask = null;
}

function makeTaskRepo(tasks: Task[]): TaskRepository {
  return {
    async findByMilestoneId(_id: string) { return tasks; },
    async save(_t: Task) { },
  };
}

function makeMilestoneRepo(milestone: Milestone | null): MilestoneRepository {
  return {
    async findById(_id: string) { return milestone; },
    async save(m: Milestone) {
      _savedMilestone = m;
      _milestoneRepoSaveCalls++;
    },
  };
}

// ── Scenario 1 & 2 — completeMilestone ───────────────────────────────────────

Given('a milestone with two linked tasks both in status Done', function () {
  resetState();
  _tasks = [
    new Task({ taskId: 'task-1', workspaceId: 'ws-1', planId: 'plan-1', title: 'Task 1', status: TaskStatus.DONE }),
    new Task({ taskId: 'task-2', workspaceId: 'ws-1', planId: 'plan-1', title: 'Task 2', status: TaskStatus.DONE }),
  ];
  _milestone = new Milestone({
    milestoneId: 'ms-1',
    workspaceId: 'ws-1',
    planId: 'plan-1',
    name: 'Sprint 1',
    targetDate: new Date('2025-12-31'),
  });
});

Given('a milestone with one linked task in status In Progress', function () {
  resetState();
  _tasks = [
    new Task({ taskId: 'task-1', workspaceId: 'ws-1', planId: 'plan-1', title: 'Done task', status: TaskStatus.DONE }),
    new Task({ taskId: 'task-2', workspaceId: 'ws-1', planId: 'plan-1', title: 'Blocking task', status: TaskStatus.IN_PROGRESS }),
  ];
  _milestone = new Milestone({
    milestoneId: 'ms-1',
    workspaceId: 'ws-1',
    planId: 'plan-1',
    name: 'Sprint 1',
    targetDate: new Date('2025-12-31'),
  });
});

When('MilestoneCompletionService completeMilestone runs for the milestone', async function () {
  const svc = new MilestoneCompletionService(makeTaskRepo(_tasks), makeMilestoneRepo(_milestone));
  try {
    await svc.completeMilestone('ms-1');
  } catch (e) {
    _completionError = e as Error;
  }
});

When('completeMilestone runs for the milestone', async function () {
  const svc = new MilestoneCompletionService(makeTaskRepo(_tasks), makeMilestoneRepo(_milestone));
  try {
    await svc.completeMilestone('ms-1');
  } catch (e) {
    _completionError = e as Error;
  }
});

Then('the Milestone is saved with status Completed and a non-null completedAt', function () {
  assert.equal(_completionError, null, `Expected no error but got: ${_completionError?.message}`);
  assert.ok(_savedMilestone, 'Milestone.save was not called');
  assert.equal(_savedMilestone.status, MilestoneStatus.COMPLETED, `Expected COMPLETED, got ${_savedMilestone.status}`);
  assert.ok(_savedMilestone.completedAt !== null, 'completedAt should not be null');
});

Then('the completion is rejected and no change is written to the milestone', function () {
  assert.ok(_completionError, 'Expected an error but none was thrown');
  assert.match(_completionError.message, /IN_PROGRESS|not Done|DONE/i);
  assert.equal(_milestoneRepoSaveCalls, 0, `Expected no milestone saves but got ${_milestoneRepoSaveCalls}`);
  assert.equal(_milestone?.status, MilestoneStatus.OPEN, `Expected OPEN, got ${_milestone?.status}`);
  assert.equal(_milestone?.completedAt, null, 'completedAt should still be null');
});

// ── Scenario 3 — cross-plan link ──────────────────────────────────────────────

Given('a task belonging to plan-A and a milestone belonging to plan-B', function () {
  resetState();
  _subjectTask = new Task({ taskId: 'task-1', workspaceId: 'ws-1', planId: 'plan-A', title: 'Task A' });
  _milestone = new Milestone({ milestoneId: 'ms-1', workspaceId: 'ws-1', planId: 'plan-B', name: 'Milestone B', targetDate: new Date('2025-12-31') });
});

When('the task is linked to the milestone of plan-B', function () {
  try {
    _subjectTask!.linkToMilestone(_milestone!.milestoneId, _milestone!.planId);
  } catch (e) {
    _linkError = e as Error;
  }
});

Then('the linkToMilestone call is rejected with a cross-plan error', function () {
  assert.ok(_linkError, 'Expected a cross-plan error but none was thrown');
  assert.match(_linkError.message, /different plan/i);
  assert.equal(_subjectTask!.milestoneId, null, 'milestoneId should still be null after rejected link');
});

// ── Scenario 4 — planId immutability ─────────────────────────────────────────

Given('an existing task with planId plan-1', function () {
  resetState();
  _subjectTask = new Task({ taskId: 'task-1', workspaceId: 'ws-1', planId: 'plan-1', title: 'Immutable task' });
});

When('a reassignPlan call is made with plan-2', function () {
  try {
    _subjectTask!.reassignPlan('plan-2');
  } catch (e) {
    _reassignError = e as Error;
  }
});

Then('the call is rejected and the stored planId remains plan-1', function () {
  assert.ok(_reassignError, 'Expected an immutability error but none was thrown');
  assert.match(_reassignError.message, /immutable/i);
  assert.equal(_subjectTask!.planId, 'plan-1', `Expected planId to remain plan-1, got ${_subjectTask!.planId}`);
});

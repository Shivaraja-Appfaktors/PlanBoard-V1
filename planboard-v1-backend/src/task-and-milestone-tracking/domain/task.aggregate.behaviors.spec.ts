import { Task, TaskStatus } from './task.aggregate';

// ── Task.create ───────────────────────────────────────────────────────────────

describe('Task.create', () => {
  it('creates task with status TO_DO by default and a generated taskId', () => {
    const task = Task.create('ws-1', 'plan-1', 'Fix the bug');
    expect(task.status).toBe(TaskStatus.TO_DO);
    expect(task.taskId).toBeTruthy();
    expect(task.planId).toBe('plan-1');
    expect(task.workspaceId).toBe('ws-1');
    expect(task.version).toBe(0);
  });

  it('requires a planId', () => {
    expect(() => Task.create('ws-1', '', 'Task')).toThrow(/requires a plan/);
  });

  it('requires a non-empty title', () => {
    expect(() => Task.create('ws-1', 'plan-1', '')).toThrow(/requires a title/);
    expect(() => Task.create('ws-1', 'plan-1', '   ')).toThrow(/requires a title/);
  });

  it('sets optional fields when provided', () => {
    const dueDate = new Date('2027-01-15');
    const task = Task.create('ws-1', 'plan-1', 'Task', 'desc', 'user-1', dueDate);
    expect(task.description).toBe('desc');
    expect(task.assigneeId).toBe('user-1');
    expect(task.dueDate).toEqual(dueDate);
  });
});

// ── Task.assign ───────────────────────────────────────────────────────────────

describe('Task.assign', () => {
  it('updates assigneeId and increments version', () => {
    const task = Task.create('ws-1', 'plan-1', 'Task');
    expect(task.version).toBe(0);
    task.assign('user-42');
    expect(task.assigneeId).toBe('user-42');
    expect(task.version).toBe(1);
  });

  it('allows re-assigning to a different member', () => {
    const task = Task.create('ws-1', 'plan-1', 'Task');
    task.assign('user-1');
    task.assign('user-2');
    expect(task.assigneeId).toBe('user-2');
    expect(task.version).toBe(2);
  });
});

// ── Task.update ───────────────────────────────────────────────────────────────

describe('Task.update', () => {
  it('updates title and increments version', () => {
    const task = Task.create('ws-1', 'plan-1', 'Old title');
    task.update({ title: 'New title' });
    expect(task.title).toBe('New title');
    expect(task.version).toBe(1);
  });

  it('updates description without changing title', () => {
    const task = Task.create('ws-1', 'plan-1', 'Title');
    task.update({ description: 'Some description' });
    expect(task.description).toBe('Some description');
    expect(task.title).toBe('Title');
  });

  it('updates dueDate to null (clear)', () => {
    const task = Task.create('ws-1', 'plan-1', 'Title', undefined, undefined, new Date());
    task.update({ dueDate: null });
    expect(task.dueDate).toBeNull();
  });

  it('rejects blank title', () => {
    const task = Task.create('ws-1', 'plan-1', 'Title');
    expect(() => task.update({ title: '' })).toThrow(/blank/);
    expect(() => task.update({ title: '   ' })).toThrow(/blank/);
    expect(task.title).toBe('Title');
    expect(task.version).toBe(0);
  });
});

// ── Task.changeStatus ─────────────────────────────────────────────────────────

describe('Task.changeStatus', () => {
  it('transitions to IN_PROGRESS and increments version', () => {
    const task = Task.create('ws-1', 'plan-1', 'Task');
    task.changeStatus(TaskStatus.IN_PROGRESS);
    expect(task.status).toBe(TaskStatus.IN_PROGRESS);
    expect(task.version).toBe(1);
  });

  it('transitions to DONE', () => {
    const task = Task.create('ws-1', 'plan-1', 'Task');
    task.changeStatus(TaskStatus.IN_PROGRESS);
    task.changeStatus(TaskStatus.DONE);
    expect(task.status).toBe(TaskStatus.DONE);
    expect(task.version).toBe(2);
  });
});

// ── Task.linkToMilestone ──────────────────────────────────────────────────────

describe('Task.linkToMilestone', () => {
  it('links to a milestone from the same plan and increments version', () => {
    const task = Task.create('ws-1', 'plan-A', 'Task');
    task.linkToMilestone('ms-1', 'plan-A');
    expect(task.milestoneId).toBe('ms-1');
    expect(task.version).toBe(1);
  });

  it('rejects linking to a milestone from a different plan', () => {
    const task = Task.create('ws-1', 'plan-A', 'Task');
    expect(() => task.linkToMilestone('ms-1', 'plan-B')).toThrow(/different plan/);
    expect(task.milestoneId).toBeNull();
    expect(task.version).toBe(0);
  });
});

// ── Task.isOverdue ────────────────────────────────────────────────────────────

describe('Task.isOverdue', () => {
  it('returns true when due date has passed and status is not Done', () => {
    const task = new Task({
      taskId: 't-1',
      workspaceId: 'ws-1',
      planId: 'plan-1',
      title: 'Past due task',
      dueDate: new Date('2020-01-01'),
      status: TaskStatus.IN_PROGRESS,
    });
    expect(task.isOverdue()).toBe(true);
  });

  it('returns true for TO_DO tasks with past due date', () => {
    const task = new Task({
      taskId: 't-2',
      workspaceId: 'ws-1',
      planId: 'plan-1',
      title: 'Past due to-do',
      dueDate: new Date('2020-01-01'),
      status: TaskStatus.TO_DO,
    });
    expect(task.isOverdue()).toBe(true);
  });

  it('returns false when task is Done even with past due date', () => {
    const task = new Task({
      taskId: 't-3',
      workspaceId: 'ws-1',
      planId: 'plan-1',
      title: 'Done task',
      dueDate: new Date('2020-01-01'),
      status: TaskStatus.DONE,
    });
    expect(task.isOverdue()).toBe(false);
  });

  it('returns false when task has no due date', () => {
    const task = Task.create('ws-1', 'plan-1', 'No due date');
    expect(task.isOverdue()).toBe(false);
  });

  it('returns false when due date is in the future', () => {
    const task = new Task({
      taskId: 't-4',
      workspaceId: 'ws-1',
      planId: 'plan-1',
      title: 'Future task',
      dueDate: new Date('2099-12-31'),
      status: TaskStatus.IN_PROGRESS,
    });
    expect(task.isOverdue()).toBe(false);
  });
});

// ── Optimistic concurrency (version tracking) ─────────────────────────────────

describe('Optimistic concurrency', () => {
  it('tracks version increments across multiple mutations', () => {
    const task = Task.create('ws-1', 'plan-1', 'Task');
    expect(task.version).toBe(0);

    task.assign('user-1');
    expect(task.version).toBe(1);

    task.changeStatus(TaskStatus.IN_PROGRESS);
    expect(task.version).toBe(2);

    task.linkToMilestone('ms-1', 'plan-1');
    expect(task.version).toBe(3);

    task.update({ title: 'Updated title' });
    expect(task.version).toBe(4);
  });

  it('preserves version when loaded from props (for round-trip from storage)', () => {
    const task = new Task({
      taskId: 'task-uuid',
      workspaceId: 'ws-1',
      planId: 'plan-1',
      title: 'Stored task',
      version: 7,
    });
    expect(task.version).toBe(7);
    task.changeStatus(TaskStatus.DONE);
    expect(task.version).toBe(8);
  });

  it('planId is immutable after creation', () => {
    const task = Task.create('ws-1', 'plan-1', 'Task');
    expect(() => task.reassignPlan('plan-2')).toThrow(/immutable/);
    expect(task.planId).toBe('plan-1');
  });
});

import { Task, TaskStatus, TaskProps } from './task.aggregate';
import { Milestone, MilestoneStatus, MilestoneProps } from './milestone.aggregate';
import {
  MilestoneCompletionService,
  TaskRepository,
  MilestoneRepository,
} from './milestone-completion.service';

// ── helpers ──────────────────────────────────────────────────────────────────

const BASE_TASK: TaskProps = {
  taskId: 'task-1',
  workspaceId: 'ws-1',
  planId: 'plan-1',
  title: 'A task',
  status: TaskStatus.DONE,
};

const BASE_MILESTONE: MilestoneProps = {
  milestoneId: 'ms-1',
  workspaceId: 'ws-1',
  planId: 'plan-1',
  name: 'A milestone',
  targetDate: new Date('2025-12-31'),
};

function makeTask(overrides: Partial<TaskProps> = {}): Task {
  return new Task({ ...BASE_TASK, ...overrides });
}

function makeMilestone(overrides: Partial<MilestoneProps> = {}): Milestone {
  return new Milestone({ ...BASE_MILESTONE, ...overrides });
}

function makeRepos(tasks: Task[], milestone: Milestone | null) {
  let savedMilestone: Milestone | null = null;
  const taskRepo: TaskRepository = {
    async findByMilestoneId(_milestoneId: string) { return tasks; },
    async save(_task: Task) { },
  };
  const milestoneRepo: MilestoneRepository = {
    async findById(_id: string) { return milestone; },
    async save(m: Milestone) { savedMilestone = m; },
  };
  return {
    taskRepo,
    milestoneRepo,
    getSavedMilestone: () => savedMilestone,
  };
}

// ── completeMilestone: happy path ─────────────────────────────────────────────

describe('MilestoneCompletionService.completeMilestone', () => {
  it('saves Completed status and non-null completedAt when all tasks are Done', async () => {
    const task1 = makeTask({ taskId: 'task-1', status: TaskStatus.DONE });
    const task2 = makeTask({ taskId: 'task-2', status: TaskStatus.DONE });
    const milestone = makeMilestone();
    const { taskRepo, milestoneRepo, getSavedMilestone } = makeRepos([task1, task2], milestone);

    const svc = new MilestoneCompletionService(taskRepo, milestoneRepo);
    const result = await svc.completeMilestone('ms-1');

    expect(result.status).toBe(MilestoneStatus.COMPLETED);
    expect(result.completedAt).not.toBeNull();
    const saved = getSavedMilestone();
    expect(saved).not.toBeNull();
    expect(saved!.status).toBe(MilestoneStatus.COMPLETED);
  });

  it('rejects completion and writes nothing when any task is not Done', async () => {
    const doneTask = makeTask({ taskId: 'task-1', status: TaskStatus.DONE });
    const inProgressTask = makeTask({ taskId: 'task-2', status: TaskStatus.IN_PROGRESS });
    const milestone = makeMilestone();
    let saveCallCount = 0;
    const taskRepo: TaskRepository = {
      async findByMilestoneId(_id: string) { return [doneTask, inProgressTask]; },
      async save(_t: Task) { saveCallCount++; },
    };
    const milestoneRepo: MilestoneRepository = {
      async findById(_id: string) { return milestone; },
      async save(_m: Milestone) { saveCallCount++; },
    };

    const svc = new MilestoneCompletionService(taskRepo, milestoneRepo);
    await expect(svc.completeMilestone('ms-1')).rejects.toThrow(/IN_PROGRESS/);

    expect(saveCallCount).toBe(0);
    expect(milestone.status).toBe(MilestoneStatus.OPEN);
    expect(milestone.completedAt).toBeNull();
  });

  it('rejects completion when milestone is not found', async () => {
    const { taskRepo, milestoneRepo } = makeRepos([], null);
    const svc = new MilestoneCompletionService(taskRepo, milestoneRepo);
    await expect(svc.completeMilestone('missing-ms')).rejects.toThrow(/not found/);
  });
});

// ── Task aggregate invariants ─────────────────────────────────────────────────

describe('Task aggregate invariants', () => {
  it('requires a planId at creation', () => {
    expect(() => makeTask({ planId: '' })).toThrow(/requires a plan/);
  });

  it('requires a title at creation', () => {
    expect(() => makeTask({ title: '' })).toThrow(/requires a title/);
  });

  it('rejects linking to a milestone from a different plan', () => {
    const task = makeTask({ planId: 'plan-A' });
    expect(() => task.linkToMilestone('ms-1', 'plan-B')).toThrow(/different plan/);
  });

  it('allows linking to a milestone from the same plan', () => {
    const task = makeTask({ planId: 'plan-A' });
    expect(() => task.linkToMilestone('ms-1', 'plan-A')).not.toThrow();
    expect(task.milestoneId).toBe('ms-1');
  });

  it('rejects reassigning planId', () => {
    const task = makeTask({ planId: 'plan-1' });
    expect(() => task.reassignPlan('plan-2')).toThrow(/immutable/);
    expect(task.planId).toBe('plan-1');
  });
});

// ── Milestone aggregate invariants ───────────────────────────────────────────

describe('Milestone aggregate invariants', () => {
  it('requires a planId at creation', () => {
    expect(() => makeMilestone({ planId: '' })).toThrow(/requires a plan/);
  });

  it('requires a name at creation', () => {
    expect(() => makeMilestone({ name: '' })).toThrow(/requires a name/);
  });

  it('requires a targetDate at creation', () => {
    expect(() => makeMilestone({ targetDate: undefined as any })).toThrow(/requires a target date/);
  });

  it('rejects reassigning planId', () => {
    const ms = makeMilestone({ planId: 'plan-1' });
    expect(() => ms.reassignPlan('plan-2')).toThrow(/immutable/);
    expect(ms.planId).toBe('plan-1');
  });

  it('records completedAt when completed', () => {
    const ms = makeMilestone();
    ms.complete(new Date('2025-12-01'));
    expect(ms.status).toBe(MilestoneStatus.COMPLETED);
    expect(ms.completedAt).toEqual(new Date('2025-12-01'));
  });

  it('rejects completing a milestone that is already completed', () => {
    const ms = makeMilestone();
    ms.complete(new Date());
    expect(() => ms.complete(new Date())).toThrow(/already completed/);
  });
});

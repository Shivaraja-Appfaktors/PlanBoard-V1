import { NotFoundException, ConflictException } from '@nestjs/common';
import { TaskAndMilestoneTrackingApplicationService } from './task-and-milestone-tracking.application-service';
import { MilestoneRepositoryImpl, TaskRepositoryImpl } from '../infrastructure/milestone.repository';
import { TaskCrudRepositoryImpl } from '../infrastructure/task.repository';
import { Milestone, MilestoneStatus } from '../domain/milestone.aggregate';
import { Task, TaskStatus } from '../domain/task.aggregate';

function makeMockMilestoneRepo(milestones: Milestone[] = [], progress = 0): jest.Mocked<MilestoneRepositoryImpl> {
  const byId = new Map(milestones.map(m => [m.milestoneId, m]));
  return {
    findById: jest.fn(async (id: string) => byId.get(id) ?? null),
    save: jest.fn(async (m: Milestone) => { byId.set(m.milestoneId, m); }),
    findByPlan: jest.fn(async () => milestones),
    getProgress: jest.fn(async () => progress),
  } as unknown as jest.Mocked<MilestoneRepositoryImpl>;
}

function makeMockTaskRepo(tasks: Task[] = []): jest.Mocked<TaskRepositoryImpl> {
  return {
    findByMilestoneId: jest.fn(async () => tasks),
    save: jest.fn(async () => {}),
  } as unknown as jest.Mocked<TaskRepositoryImpl>;
}

function makeMockTaskCrudRepo(): jest.Mocked<TaskCrudRepositoryImpl> {
  return {
    findById: jest.fn(async () => null),
    findAll: jest.fn(async () => []),
    save: jest.fn(async (t: Task) => t),
    planExists: jest.fn(async () => true),
    isMember: jest.fn(async () => true),
    getMilestonePlanId: jest.fn(async () => null),
  } as unknown as jest.Mocked<TaskCrudRepositoryImpl>;
}

function makeMs(overrides: Partial<{ milestoneId: string; status: MilestoneStatus }> = {}): Milestone {
  return new Milestone({
    milestoneId: overrides.milestoneId ?? 'ms-1',
    workspaceId: 'ws-1',
    planId: 'plan-1',
    name: 'Sprint 1',
    targetDate: new Date('2026-06-30'),
    status: overrides.status,
  });
}

describe('defineMilestone', () => {
  it('creates and returns a milestone with status Open', async () => {
    const milestoneRepo = makeMockMilestoneRepo();
    const taskRepo = makeMockTaskRepo();
    const svc = new TaskAndMilestoneTrackingApplicationService(milestoneRepo, taskRepo, makeMockTaskCrudRepo());

    const result = await svc.defineMilestone('ws-1', 'plan-1', 'Q1 Milestone', '', new Date('2026-03-31'));

    expect(result.name).toBe('Q1 Milestone');
    expect(result.status).toBe('Open');
    expect(milestoneRepo.save).toHaveBeenCalledTimes(1);
  });
});

describe('updateMilestone', () => {
  it('updates name and returns updated milestone', async () => {
    const ms = makeMs();
    const milestoneRepo = makeMockMilestoneRepo([ms]);
    const svc = new TaskAndMilestoneTrackingApplicationService(milestoneRepo, makeMockTaskRepo(), makeMockTaskCrudRepo());

    const result = await svc.updateMilestone('ms-1', 'New Name', undefined, undefined);

    expect(result.name).toBe('New Name');
    expect(milestoneRepo.save).toHaveBeenCalledTimes(1);
  });

  it('throws NotFoundException for unknown milestoneId', async () => {
    const milestoneRepo = makeMockMilestoneRepo([]);
    const svc = new TaskAndMilestoneTrackingApplicationService(milestoneRepo, makeMockTaskRepo(), makeMockTaskCrudRepo());

    await expect(svc.updateMilestone('unknown-id', 'New Name')).rejects.toThrow(NotFoundException);
  });
});

describe('completeMilestone', () => {
  it('returns Completed milestone when all linked tasks are Done', async () => {
    const ms = makeMs();
    const doneTask = new Task({ taskId: 't-1', workspaceId: 'ws-1', planId: 'plan-1', title: 'Task', status: TaskStatus.DONE });
    const milestoneRepo = makeMockMilestoneRepo([ms]);
    const taskRepo = makeMockTaskRepo([doneTask]);
    const svc = new TaskAndMilestoneTrackingApplicationService(milestoneRepo, taskRepo, makeMockTaskCrudRepo());

    const result = await svc.completeMilestone('ms-1');

    expect(result.status).toBe('Completed');
    expect(result.completedAt).not.toBeNull();
  });

  it('throws ConflictException (409) when any linked task is not Done', async () => {
    const ms = makeMs();
    const inProgressTask = new Task({ taskId: 't-2', workspaceId: 'ws-1', planId: 'plan-1', title: 'Blocking', status: TaskStatus.IN_PROGRESS });
    const milestoneRepo = makeMockMilestoneRepo([ms]);
    const taskRepo = makeMockTaskRepo([inProgressTask]);
    const svc = new TaskAndMilestoneTrackingApplicationService(milestoneRepo, taskRepo, makeMockTaskCrudRepo());

    await expect(svc.completeMilestone('ms-1')).rejects.toThrow(ConflictException);
  });

  it('throws NotFoundException when milestone does not exist', async () => {
    const milestoneRepo = makeMockMilestoneRepo([]);
    const svc = new TaskAndMilestoneTrackingApplicationService(milestoneRepo, makeMockTaskRepo(), makeMockTaskCrudRepo());

    await expect(svc.completeMilestone('no-such-ms')).rejects.toThrow(NotFoundException);
  });
});

describe('getMilestoneById', () => {
  it('returns milestone with progress', async () => {
    const ms = makeMs();
    const milestoneRepo = makeMockMilestoneRepo([ms], 0.5);
    const svc = new TaskAndMilestoneTrackingApplicationService(milestoneRepo, makeMockTaskRepo(), makeMockTaskCrudRepo());

    const result = await svc.getMilestoneById('ms-1');

    expect(result.milestoneId).toBe('ms-1');
    expect(result.progress).toBe(0.5);
  });

  it('throws NotFoundException for unknown milestoneId', async () => {
    const milestoneRepo = makeMockMilestoneRepo([]);
    const svc = new TaskAndMilestoneTrackingApplicationService(milestoneRepo, makeMockTaskRepo(), makeMockTaskCrudRepo());

    await expect(svc.getMilestoneById('unknown')).rejects.toThrow(NotFoundException);
  });
});

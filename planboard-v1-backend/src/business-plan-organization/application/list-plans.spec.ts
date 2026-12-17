import { NotFoundException } from '@nestjs/common';
import { Plan } from '../domain/plan.aggregate';
import { PlanStatus } from '../domain/plan-status';
import { PlanRepository, PagedPlans } from '../infrastructure/plan.repository';
import { BusinessPlanOrganizationApplicationService } from './business-plan-organization.application-service';
import { ListPlansQueryDto, MAX_PAGE_SIZE } from '../interface/dto/list-plans.query.dto';

const WS_A = 'ws-a-uuid';
const WS_B = 'ws-b-uuid';
const OWNER_1 = 'owner-1-uuid';
const OWNER_2 = 'owner-2-uuid';

function makePlan(overrides: Partial<ConstructorParameters<typeof Plan>[0]> = {}): Plan {
  return new Plan({
    planId: 'plan-uuid-1',
    workspaceId: WS_A,
    name: 'Test Plan',
    goals: '',
    ownerId: OWNER_1,
    status: PlanStatus.ACTIVE,
    ...overrides,
  });
}

function makeRepo(overrides: Partial<PlanRepository> = {}): PlanRepository {
  return {
    findFiltered: jest.fn(),
    findById: jest.fn(),
    findByWorkspaceAndId: jest.fn(),
    findByWorkspace: jest.fn(),
    save: jest.fn(),
    ...overrides,
  } as unknown as PlanRepository;
}

describe('BusinessPlanOrganizationApplicationService — listPlans', () => {
  it('returns only plans for the caller workspace', async () => {
    const planA = makePlan({ workspaceId: WS_A, planId: 'p1' });
    const repo = makeRepo({
      findFiltered: jest.fn().mockResolvedValue({
        items: [planA],
        total: 1,
        pageNumber: 1,
        pageSize: 20,
      } satisfies PagedPlans),
    });
    const svc = new BusinessPlanOrganizationApplicationService(repo);

    const result = await svc.listPlans(WS_A, {});

    expect(result.items).toHaveLength(1);
    expect(result.items[0].workspaceId).toBe(WS_A);
    expect((repo.findFiltered as jest.Mock).mock.calls[0][0]).toBe(WS_A);
  });

  it('filters by status when provided', async () => {
    const activePlan = makePlan({ status: PlanStatus.ACTIVE, planId: 'p2' });
    const repo = makeRepo({
      findFiltered: jest.fn().mockResolvedValue({
        items: [activePlan],
        total: 1,
        pageNumber: 1,
        pageSize: 20,
      } satisfies PagedPlans),
    });
    const svc = new BusinessPlanOrganizationApplicationService(repo);
    const query: ListPlansQueryDto = { status: PlanStatus.ACTIVE };

    const result = await svc.listPlans(WS_A, query);

    expect(result.items).toHaveLength(1);
    expect(result.items[0].status).toBe(PlanStatus.ACTIVE);
    const capturedQuery = (repo.findFiltered as jest.Mock).mock.calls[0][1] as ListPlansQueryDto;
    expect(capturedQuery.status).toBe(PlanStatus.ACTIVE);
  });

  it('filters by ownerId when provided', async () => {
    const plan = makePlan({ ownerId: OWNER_1, planId: 'p3' });
    const repo = makeRepo({
      findFiltered: jest.fn().mockResolvedValue({
        items: [plan],
        total: 1,
        pageNumber: 1,
        pageSize: 20,
      } satisfies PagedPlans),
    });
    const svc = new BusinessPlanOrganizationApplicationService(repo);
    const query: ListPlansQueryDto = { ownerId: OWNER_1 };

    const result = await svc.listPlans(WS_A, query);

    expect(result.items[0].ownerId).toBe(OWNER_1);
    const capturedQuery = (repo.findFiltered as jest.Mock).mock.calls[0][1] as ListPlansQueryDto;
    expect(capturedQuery.ownerId).toBe(OWNER_1);
  });

  it('enforces page size within limit — repo receives bounded pageSize', async () => {
    const repo = makeRepo({
      findFiltered: jest.fn().mockResolvedValue({
        items: [],
        total: 0,
        pageNumber: 1,
        pageSize: MAX_PAGE_SIZE,
      } satisfies PagedPlans),
    });
    const svc = new BusinessPlanOrganizationApplicationService(repo);
    const query: ListPlansQueryDto = { pageSize: MAX_PAGE_SIZE };

    await svc.listPlans(WS_A, query);

    const capturedQuery = (repo.findFiltered as jest.Mock).mock.calls[0][1] as ListPlansQueryDto;
    expect(capturedQuery.pageSize).toBeLessThanOrEqual(MAX_PAGE_SIZE);
  });

  it('never exposes plans from a different workspace', async () => {
    const repo = makeRepo({
      findFiltered: jest.fn().mockImplementation(async (wsId: string) => ({
        items: [],
        total: 0,
        pageNumber: 1,
        pageSize: 20,
      } satisfies PagedPlans)),
    });
    const svc = new BusinessPlanOrganizationApplicationService(repo);

    await svc.listPlans(WS_B, {});

    const calledWith = (repo.findFiltered as jest.Mock).mock.calls[0][0];
    expect(calledWith).toBe(WS_B);
  });
});

describe('BusinessPlanOrganizationApplicationService — getPlanById', () => {
  it('returns plan DTO when plan exists in workspace', async () => {
    const plan = makePlan({ planId: 'p-exists', workspaceId: WS_A });
    const repo = makeRepo({
      findByWorkspaceAndId: jest.fn().mockResolvedValue(plan),
    });
    const svc = new BusinessPlanOrganizationApplicationService(repo);

    const dto = await svc.getPlanById(WS_A, 'p-exists');

    expect(dto.planId).toBe('p-exists');
    expect(dto.workspaceId).toBe(WS_A);
  });

  it('throws NotFoundException when plan does not exist', async () => {
    const repo = makeRepo({
      findByWorkspaceAndId: jest.fn().mockResolvedValue(null),
    });
    const svc = new BusinessPlanOrganizationApplicationService(repo);

    await expect(svc.getPlanById(WS_A, 'missing-id')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws NotFoundException when plan belongs to another workspace', async () => {
    const repo = makeRepo({
      findByWorkspaceAndId: jest.fn().mockResolvedValue(null),
    });
    const svc = new BusinessPlanOrganizationApplicationService(repo);

    await expect(svc.getPlanById(WS_B, 'p-exists')).rejects.toBeInstanceOf(NotFoundException);
  });
});

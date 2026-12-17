import { NotFoundException } from '@nestjs/common';
import { ProgressQueriesHandler, MOCK_PLAN_ID, MOCK_WORKSPACE_ID } from './progress-queries.handler';
import { DatabaseService } from '../../database/database.service';

function makeDb(queryImpl: (sql: string, params: unknown[]) => { rows: Record<string, unknown>[] }): DatabaseService {
  return {
    getPool: () => ({
      query: (sql: string, params: unknown[]) => Promise.resolve(queryImpl(sql, params)),
    }),
  } as unknown as DatabaseService;
}

describe('ProgressQueriesHandler', () => {
  describe('getProgressDashboard', () => {
    it('returns all plans with task and milestone counts', async () => {
      const db = makeDb(() => ({
        rows: [
          {
            plan_id: 'plan-1',
            plan_name: 'Alpha Plan',
            task_total: '5',
            task_done: '3',
            milestone_total: '2',
            milestone_done: '1',
          },
        ],
      }));
      const handler = new ProgressQueriesHandler(db);
      const result = await handler.getProgressDashboard('ws-1');
      expect(result.plans).toHaveLength(1);
      expect(result.plans[0]).toMatchObject({
        planId: 'plan-1',
        planName: 'Alpha Plan',
        taskTotal: 5,
        taskDone: 3,
        milestoneTotal: 2,
        milestoneDone: 1,
      });
    });

    it('returns single plan when planId is provided and plan exists', async () => {
      const db = makeDb(() => ({
        rows: [
          {
            plan_id: 'plan-abc',
            plan_name: 'Specific Plan',
            task_total: '2',
            task_done: '2',
            milestone_total: '1',
            milestone_done: '0',
          },
        ],
      }));
      const handler = new ProgressQueriesHandler(db);
      const result = await handler.getProgressDashboard('ws-1', 'plan-abc');
      expect(result.plans).toHaveLength(1);
      expect(result.plans[0].planId).toBe('plan-abc');
    });

    it('throws NotFoundException when planId is provided and plan does not exist', async () => {
      const db = makeDb(() => ({ rows: [] }));
      const handler = new ProgressQueriesHandler(db);
      await expect(handler.getProgressDashboard('ws-1', 'nonexistent-id'))
        .rejects.toThrow(NotFoundException);
    });

    it('returns empty plans array when workspace has no plans', async () => {
      const db = makeDb(() => ({ rows: [] }));
      const handler = new ProgressQueriesHandler(db);
      const result = await handler.getProgressDashboard('ws-empty');
      expect(result.plans).toHaveLength(0);
    });
  });

  describe('listOverdueItems', () => {
    it('returns overdue tasks and milestones combined', async () => {
      let callCount = 0;
      const db = makeDb(() => {
        callCount++;
        if (callCount === 1) return { rows: [{ total: '3' }] };
        return {
          rows: [
            { type: 'task', id: 't1', plan_id: 'p1', title: 'Late Task', due_date: '2026-01-01', status: 'To Do' },
            { type: 'milestone', id: 'm1', plan_id: 'p1', title: 'Late MS', due_date: '2026-02-01', status: 'Open' },
          ],
        };
      });
      const handler = new ProgressQueriesHandler(db);
      const result = await handler.listOverdueItems('ws-1');
      expect(result.total).toBe(3);
      expect(result.items).toHaveLength(2);
      expect(result.items[0].type).toBe('task');
      expect(result.items[1].type).toBe('milestone');
    });

    it('returns paged results with correct metadata', async () => {
      let callCount = 0;
      const db = makeDb(() => {
        callCount++;
        if (callCount === 1) return { rows: [{ total: '5' }] };
        return {
          rows: [
            { type: 'task', id: 't1', plan_id: 'p1', title: 'Late Task', due_date: '2026-01-01', status: 'In Progress' },
          ],
        };
      });
      const handler = new ProgressQueriesHandler(db);
      const result = await handler.listOverdueItems('ws-1', undefined, 2, 1);
      expect(result.total).toBe(5);
      expect(result.pageNumber).toBe(2);
      expect(result.pageSize).toBe(1);
      expect(result.items).toHaveLength(1);
    });

    it('filters by planId when provided', async () => {
      let capturedSql = '';
      const db = {
        getPool: () => ({
          query: (sql: string, params: unknown[]) => {
            capturedSql += sql;
            if (capturedSql.includes('total')) return Promise.resolve({ rows: [{ total: '1' }] });
            return Promise.resolve({ rows: [{ type: 'task', id: 't1', plan_id: 'p1', title: 'T', due_date: '2026-01-01', status: 'To Do' }] });
          },
        }),
      } as unknown as DatabaseService;
      const handler = new ProgressQueriesHandler(db);
      await handler.listOverdueItems('ws-1', 'plan-xyz');
      expect(capturedSql).toContain('plan_id');
    });

    it('returns empty items when no overdue items exist', async () => {
      let callCount = 0;
      const db = makeDb(() => {
        callCount++;
        if (callCount === 1) return { rows: [{ total: '0' }] };
        return { rows: [] };
      });
      const handler = new ProgressQueriesHandler(db);
      const result = await handler.listOverdueItems('ws-1');
      expect(result.total).toBe(0);
      expect(result.items).toHaveLength(0);
    });
  });

  describe('MOCK_INFRA mode', () => {
    it('returns seeded dashboard data without DB', async () => {
      process.env.MOCK_INFRA = '1';
      const db = { getPool: () => null } as unknown as DatabaseService;
      const handler = new ProgressQueriesHandler(db);
      handler.onApplicationBootstrap();
      const result = await handler.getProgressDashboard(MOCK_WORKSPACE_ID);
      expect(result.plans.length).toBeGreaterThan(0);
      expect(result.plans[0].planId).toBe(MOCK_PLAN_ID);
      delete process.env.MOCK_INFRA;
    });

    it('returns 404 for unknown planId without DB', async () => {
      process.env.MOCK_INFRA = '1';
      const db = { getPool: () => null } as unknown as DatabaseService;
      const handler = new ProgressQueriesHandler(db);
      handler.onApplicationBootstrap();
      await expect(handler.getProgressDashboard(MOCK_WORKSPACE_ID, 'unknown-plan-id'))
        .rejects.toThrow(NotFoundException);
      delete process.env.MOCK_INFRA;
    });

    it('returns seeded overdue items without DB', async () => {
      process.env.MOCK_INFRA = '1';
      const db = { getPool: () => null } as unknown as DatabaseService;
      const handler = new ProgressQueriesHandler(db);
      handler.onApplicationBootstrap();
      const result = await handler.listOverdueItems(MOCK_WORKSPACE_ID);
      expect(result.items.length).toBeGreaterThan(0);
      expect(result.total).toBeGreaterThan(0);
      delete process.env.MOCK_INFRA;
    });
  });
});

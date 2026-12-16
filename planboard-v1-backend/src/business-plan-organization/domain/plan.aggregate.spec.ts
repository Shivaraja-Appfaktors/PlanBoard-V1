import { Plan, PlanArchivedError, PlanAlreadyArchivedError } from './plan.aggregate';
import { PlanStatus } from './plan-status';

describe('Plan aggregate', () => {
  describe('create', () => {
    it('creates a plan with status Active', () => {
      const plan = Plan.create('ws-1', 'My Plan', 'Some goals', 'owner-1');
      expect(plan.status).toBe(PlanStatus.ACTIVE);
      expect(plan.name).toBe('My Plan');
      expect(plan.ownerId).toBe('owner-1');
    });

    it('assigns exactly one accountable owner', () => {
      const plan = Plan.create('ws-1', 'My Plan', '', 'owner-1');
      expect(plan.ownerId).toBe('owner-1');
    });

    it('sets the workspace on creation', () => {
      const plan = Plan.create('ws-99', 'Plan', '', 'owner-1');
      expect(plan.workspaceId).toBe('ws-99');
    });

    it('throws when name is empty', () => {
      expect(() => Plan.create('ws-1', '', '', 'owner-1')).toThrow('Plan name is required');
    });

    it('throws when name is whitespace only', () => {
      expect(() => Plan.create('ws-1', '   ', '', 'owner-1')).toThrow('Plan name is required');
    });

    it('throws when ownerId is missing', () => {
      expect(() => Plan.create('ws-1', 'My Plan', '', '')).toThrow('Plan ownerId is required');
    });

    it('defaults goals to empty string when not provided', () => {
      const plan = Plan.create('ws-1', 'My Plan', '', 'owner-1');
      expect(plan.goals).toBe('');
    });

    it('generates a unique planId', () => {
      const p1 = Plan.create('ws-1', 'Plan A', '', 'owner-1');
      const p2 = Plan.create('ws-1', 'Plan B', '', 'owner-1');
      expect(p1.planId).not.toBe(p2.planId);
    });
  });

  describe('update', () => {
    it('updates name on an active plan', () => {
      const plan = Plan.create('ws-1', 'Old Name', '', 'owner-1');
      plan.update('New Name', undefined, undefined, undefined);
      expect(plan.name).toBe('New Name');
    });

    it('updates goals on an active plan', () => {
      const plan = Plan.create('ws-1', 'Plan', 'Old Goals', 'owner-1');
      plan.update(undefined, 'New Goals', undefined, undefined);
      expect(plan.goals).toBe('New Goals');
    });

    it('updates ownerId on an active plan', () => {
      const plan = Plan.create('ws-1', 'Plan', '', 'owner-1');
      plan.update(undefined, undefined, 'owner-2', undefined);
      expect(plan.ownerId).toBe('owner-2');
    });

    it('updates status to Completed on an active plan', () => {
      const plan = Plan.create('ws-1', 'Plan', '', 'owner-1');
      plan.update(undefined, undefined, undefined, PlanStatus.COMPLETED);
      expect(plan.status).toBe(PlanStatus.COMPLETED);
    });

    it('throws PlanArchivedError when updating an archived plan', () => {
      const plan = Plan.create('ws-1', 'My Plan', '', 'owner-1');
      plan.archive();
      expect(() => plan.update('New Name', undefined, undefined, undefined)).toThrow(PlanArchivedError);
    });

    it('archived plan remains unchanged after failed update attempt', () => {
      const plan = Plan.create('ws-1', 'Original', '', 'owner-1');
      plan.archive();
      try { plan.update('Changed', undefined, undefined, undefined); } catch { /* expected */ }
      expect(plan.name).toBe('Original');
      expect(plan.status).toBe(PlanStatus.ARCHIVED);
    });
  });

  describe('archive', () => {
    it('archives an active plan successfully', () => {
      const plan = Plan.create('ws-1', 'My Plan', '', 'owner-1');
      plan.archive();
      expect(plan.status).toBe(PlanStatus.ARCHIVED);
    });

    it('archives a completed plan successfully', () => {
      const plan = Plan.create('ws-1', 'My Plan', '', 'owner-1');
      plan.update(undefined, undefined, undefined, PlanStatus.COMPLETED);
      plan.archive();
      expect(plan.status).toBe(PlanStatus.ARCHIVED);
    });

    it('throws PlanAlreadyArchivedError on double archive', () => {
      const plan = Plan.create('ws-1', 'My Plan', '', 'owner-1');
      plan.archive();
      expect(() => plan.archive()).toThrow(PlanAlreadyArchivedError);
    });

    it('archived plan cannot be edited — invariant enforced', () => {
      const plan = Plan.create('ws-1', 'My Plan', '', 'owner-1');
      plan.archive();
      expect(() => plan.update('Other Name', undefined, undefined, undefined)).toThrow(PlanArchivedError);
    });
  });

  describe('toDTO', () => {
    it('exposes all fields including planId and workspaceId', () => {
      const plan = Plan.create('ws-1', 'DTO Plan', 'goals text', 'owner-1');
      const dto = plan.toDTO();
      expect(dto.planId).toBe(plan.planId);
      expect(dto.workspaceId).toBe('ws-1');
      expect(dto.name).toBe('DTO Plan');
      expect(dto.goals).toBe('goals text');
      expect(dto.ownerId).toBe('owner-1');
      expect(dto.status).toBe(PlanStatus.ACTIVE);
    });
  });
});

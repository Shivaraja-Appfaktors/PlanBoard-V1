import { ForbiddenException } from '@nestjs/common';
import { CommentAccessService, IPlanShareLookup } from './comment-access.service';
import { PlanShare } from './plan-share.aggregate';

function makeShare(planId: string, teamMemberId: string): PlanShare {
  return new PlanShare({ planShareId: 'share-1', planId, teamMemberId });
}

function makeLookup(result: PlanShare | null): IPlanShareLookup {
  return {
    async findByPlanAndMember(_planId: string, _memberId: string): Promise<PlanShare | null> {
      return result;
    },
  };
}

describe('CommentAccessService.verifyCommentAccess', () => {
  it('resolves when the member holds a plan share', async () => {
    const share = makeShare('plan-1', 'member-1');
    const svc = new CommentAccessService(makeLookup(share));
    await expect(svc.verifyCommentAccess('plan-1', 'member-1')).resolves.toBeUndefined();
  });

  it('throws ForbiddenException when no plan share exists', async () => {
    const svc = new CommentAccessService(makeLookup(null));
    await expect(svc.verifyCommentAccess('plan-1', 'member-2')).rejects.toThrow(ForbiddenException);
  });

  it('throws ForbiddenException with descriptive message', async () => {
    const svc = new CommentAccessService(makeLookup(null));
    await expect(svc.verifyCommentAccess('plan-99', 'member-99'))
      .rejects.toThrow(/no access/i);
  });

  it('calls the lookup with the provided planId and teamMemberId', async () => {
    let capturedPlanId = '';
    let capturedMemberId = '';
    const lookup: IPlanShareLookup = {
      async findByPlanAndMember(p: string, m: string) {
        capturedPlanId = p;
        capturedMemberId = m;
        return makeShare(p, m);
      },
    };
    const svc = new CommentAccessService(lookup);
    await svc.verifyCommentAccess('plan-abc', 'member-xyz');
    expect(capturedPlanId).toBe('plan-abc');
    expect(capturedMemberId).toBe('member-xyz');
  });

  it('resolves for different plan shares without cross-contamination', async () => {
    const share = makeShare('plan-A', 'member-A');
    const lookup: IPlanShareLookup = {
      async findByPlanAndMember(p: string, m: string) {
        return p === 'plan-A' && m === 'member-A' ? share : null;
      },
    };
    const svc = new CommentAccessService(lookup);
    await expect(svc.verifyCommentAccess('plan-A', 'member-A')).resolves.toBeUndefined();
    await expect(svc.verifyCommentAccess('plan-B', 'member-A')).rejects.toThrow(ForbiddenException);
  });
});

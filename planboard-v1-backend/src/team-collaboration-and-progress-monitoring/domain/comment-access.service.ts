import { ForbiddenException, Injectable } from '@nestjs/common';
import { PlanShare } from './plan-share.aggregate';

export interface IPlanShareLookup {
  findByPlanAndMember(planId: string, teamMemberId: string): Promise<PlanShare | null>;
}

@Injectable()
export class CommentAccessService {
  constructor(private readonly planShareLookup: IPlanShareLookup) {}

  async verifyCommentAccess(planId: string, teamMemberId: string): Promise<void> {
    const share = await this.planShareLookup.findByPlanAndMember(planId, teamMemberId);
    if (!share) {
      throw new ForbiddenException('Member has no access to the plan');
    }
  }
}

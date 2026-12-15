import { Injectable, Logger } from '@nestjs/common';
import { CommentTargetType } from '../domain/comment.aggregate';
import { CommentAccessService } from '../domain/comment-access.service';
import { PlanShareRepository } from '../infrastructure/plan-share.repository';
import { CommentRepository } from '../infrastructure/comment.repository';

@Injectable()
export class TeamCollaborationApplicationService {
  private readonly logger = new Logger(TeamCollaborationApplicationService.name);

  constructor(
    private readonly planShareRepo: PlanShareRepository,
    private readonly commentRepo: CommentRepository,
    private readonly commentAccessService: CommentAccessService,
  ) {}

  async sharePlan(planId: string, teamMemberId: string, responsibility: string) {
    this.logger.log(`sharePlan planId=${planId} teamMemberId=${teamMemberId}`);
    const share = await this.planShareRepo.create(planId, teamMemberId, responsibility ?? '');
    return share.toDTO();
  }

  async listPlanShares(planId: string) {
    const shares = await this.planShareRepo.findByPlanId(planId);
    return shares.map(s => s.toDTO());
  }

  async revokePlanShare(planShareId: string) {
    this.logger.log(`revokePlanShare planShareId=${planShareId}`);
    await this.planShareRepo.delete(planShareId);
  }

  async assignResponsibility(planShareId: string, responsibility: string) {
    this.logger.log(`assignResponsibility planShareId=${planShareId}`);
    const share = await this.planShareRepo.updateResponsibility(planShareId, responsibility);
    return share.toDTO();
  }

  async addComment(
    targetType: CommentTargetType,
    targetId: string,
    planId: string,
    authorId: string,
    body: string,
  ) {
    this.logger.log(`addComment planId=${planId} authorId=${authorId}`);
    await this.commentAccessService.verifyCommentAccess(planId, authorId);
    const comment = await this.commentRepo.create(targetType, targetId, planId, authorId, body);
    return comment.toDTO();
  }

  async listCommentsForTarget(
    targetType: CommentTargetType,
    targetId: string,
    pageNumber?: number,
    pageSize?: number,
  ) {
    const comments = await this.commentRepo.findByTarget(targetType, targetId, pageNumber, pageSize);
    return comments.map(c => c.toDTO());
  }
}

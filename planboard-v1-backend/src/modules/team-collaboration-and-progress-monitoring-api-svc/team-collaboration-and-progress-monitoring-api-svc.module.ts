import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { PlanShareRepository } from '../../team-collaboration-and-progress-monitoring/infrastructure/plan-share.repository';
import { CommentRepository } from '../../team-collaboration-and-progress-monitoring/infrastructure/comment.repository';
import { CommentAccessService } from '../../team-collaboration-and-progress-monitoring/domain/comment-access.service';
import { TeamCollaborationApplicationService } from '../../team-collaboration-and-progress-monitoring/application/team-collaboration.application-service';
import { CollaborationController } from '../../team-collaboration-and-progress-monitoring/interface/collaboration.controller';
import { ProgressQueriesHandler } from '../../team-collaboration-and-progress-monitoring/application/progress-queries.handler';
import { ProgressController } from '../../team-collaboration-and-progress-monitoring/interface/progress.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [CollaborationController, ProgressController],
  providers: [
    PlanShareRepository,
    CommentRepository,
    {
      provide: CommentAccessService,
      useFactory: (planShareRepo: PlanShareRepository) =>
        new CommentAccessService(planShareRepo),
      inject: [PlanShareRepository],
    },
    TeamCollaborationApplicationService,
    ProgressQueriesHandler,
  ],
})
export class TeamCollaborationAndProgressMonitoringApiSvcModule {}

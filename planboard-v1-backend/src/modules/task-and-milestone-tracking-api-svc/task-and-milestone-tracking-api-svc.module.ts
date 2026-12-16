import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { MilestoneRepositoryImpl, TaskRepositoryImpl } from '../../task-and-milestone-tracking/infrastructure/milestone.repository';
import { TaskAndMilestoneTrackingApplicationService } from '../../task-and-milestone-tracking/application/task-and-milestone-tracking.application-service';
import { MilestonesController } from '../../task-and-milestone-tracking/interface/milestones.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [MilestonesController],
  providers: [MilestoneRepositoryImpl, TaskRepositoryImpl, TaskAndMilestoneTrackingApplicationService],
})
export class TaskAndMilestoneTrackingApiSvcModule {}

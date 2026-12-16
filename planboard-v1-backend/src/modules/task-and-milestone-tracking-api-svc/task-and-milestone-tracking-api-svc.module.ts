import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { MilestoneRepositoryImpl, TaskRepositoryImpl } from '../../task-and-milestone-tracking/infrastructure/milestone.repository';
import { TaskCrudRepositoryImpl } from '../../task-and-milestone-tracking/infrastructure/task.repository';
import { TaskAndMilestoneTrackingApplicationService } from '../../task-and-milestone-tracking/application/task-and-milestone-tracking.application-service';
import { MilestonesController } from '../../task-and-milestone-tracking/interface/milestones.controller';
import { TasksController } from '../../task-and-milestone-tracking/interface/tasks.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [MilestonesController, TasksController],
  providers: [MilestoneRepositoryImpl, TaskRepositoryImpl, TaskCrudRepositoryImpl, TaskAndMilestoneTrackingApplicationService],
})
export class TaskAndMilestoneTrackingApiSvcModule {}

import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { PlanRepository } from '../../business-plan-organization/infrastructure/plan.repository';
import { BusinessPlanOrganizationApplicationService } from '../../business-plan-organization/application/business-plan-organization.application-service';
import { PlansController } from '../../business-plan-organization/interface/plans.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [PlansController],
  providers: [PlanRepository, BusinessPlanOrganizationApplicationService],
})
export class BusinessPlanOrganizationApiSvcModule {}

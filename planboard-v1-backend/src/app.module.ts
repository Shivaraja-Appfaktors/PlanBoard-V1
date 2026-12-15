import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { envValidationSchema } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { AuthGuard } from './auth/auth.guard';
import { SessionRevocationService } from './auth/session-revocation.service';
import { HealthController } from './health/health.controller';
import { RequestLoggerMiddleware } from './common/logging/logger';
import { BusinessPlanOrganizationApiSvcModule } from './modules/business-plan-organization-api-svc/business-plan-organization-api-svc.module';
import { TaskAndMilestoneTrackingApiSvcModule } from './modules/task-and-milestone-tracking-api-svc/task-and-milestone-tracking-api-svc.module';
import { TeamCollaborationAndProgressMonitoringApiSvcModule } from './modules/team-collaboration-and-progress-monitoring-api-svc/team-collaboration-and-progress-monitoring-api-svc.module';
import { WorkspaceAccessAndShellApiSvcModule } from './modules/workspace-access-and-shell-api-svc/workspace-access-and-shell-api-svc.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
      validationOptions: { abortEarly: false },
    }),
    DatabaseModule,
    BusinessPlanOrganizationApiSvcModule,
    TaskAndMilestoneTrackingApiSvcModule,
    TeamCollaborationAndProgressMonitoringApiSvcModule,
    WorkspaceAccessAndShellApiSvcModule,
  ],
  controllers: [HealthController],
  providers: [
    SessionRevocationService,
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }
}

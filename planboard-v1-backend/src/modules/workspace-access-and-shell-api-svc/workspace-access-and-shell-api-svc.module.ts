import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module';
import { UserRepository } from '../../workspace-access-and-shell/infrastructure/user.repository';
import { WorkspaceAccessApplicationService } from '../../workspace-access-and-shell/application/workspace-access.application-service';
import { AuthController } from '../../workspace-access-and-shell/interface/auth.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [AuthController],
  providers: [UserRepository, WorkspaceAccessApplicationService],
})
export class WorkspaceAccessAndShellApiSvcModule {}

import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import type { JwtPayload } from 'jsonwebtoken';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { ProgressQueriesHandler } from '../application/progress-queries.handler';
import { OverdueItemsQueryDto, ProgressDashboardQueryDto } from './dto/progress.query.dto';

@Controller()
@UseGuards(RolesGuard)
@Roles('TEAM_MEMBER', 'WORKSPACE_ADMIN')
export class ProgressController {
  constructor(private readonly handler: ProgressQueriesHandler) {}

  @Get('progress-dashboard')
  async getProgressDashboard(@Query() query: ProgressDashboardQueryDto, @Req() req: Request) {
    const payload = (req as any)['user'] as JwtPayload;
    const workspaceId = payload['workspaceId'] as string;
    return this.handler.getProgressDashboard(workspaceId, query.planId);
  }

  @Get('overdue-items')
  async listOverdueItems(@Query() query: OverdueItemsQueryDto, @Req() req: Request) {
    const payload = (req as any)['user'] as JwtPayload;
    const workspaceId = payload['workspaceId'] as string;
    return this.handler.listOverdueItems(
      workspaceId,
      query.planId,
      query.pageNumber,
      query.pageSize,
    );
  }
}

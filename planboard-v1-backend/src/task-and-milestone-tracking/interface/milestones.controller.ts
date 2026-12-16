import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import type { JwtPayload } from 'jsonwebtoken';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { TaskAndMilestoneTrackingApplicationService } from '../application/task-and-milestone-tracking.application-service';
import { DefineMilestoneDto, UpdateMilestoneDto, ListMilestonesQuery } from './dto/milestone.dto';

@Controller()
@UseGuards(RolesGuard)
@Roles('TEAM_MEMBER', 'WORKSPACE_ADMIN')
export class MilestonesController {
  constructor(private readonly svc: TaskAndMilestoneTrackingApplicationService) {}

  @Post('milestones')
  @HttpCode(HttpStatus.CREATED)
  async defineMilestone(@Body() dto: DefineMilestoneDto, @Req() req: Request) {
    const payload = (req as any)['user'] as JwtPayload;
    const workspaceId: string = payload['workspaceId'] as string;
    return this.svc.defineMilestone(
      workspaceId,
      dto.planId,
      dto.name,
      dto.description ?? '',
      new Date(dto.targetDate),
    );
  }

  @Get('milestones')
  async listMilestones(@Query() query: ListMilestonesQuery, @Req() req: Request) {
    const payload = (req as any)['user'] as JwtPayload;
    const workspaceId: string = payload['workspaceId'] as string;
    return this.svc.listMilestones(
      workspaceId,
      query.planId,
      query.status,
      query.pageNumber,
      query.pageSize,
    );
  }

  @Get('milestones/:milestoneId')
  async getMilestoneById(@Param('milestoneId') milestoneId: string) {
    return this.svc.getMilestoneById(milestoneId);
  }

  @Patch('milestones/:milestoneId')
  async updateMilestone(
    @Param('milestoneId') milestoneId: string,
    @Body() dto: UpdateMilestoneDto,
  ) {
    const targetDate = dto.targetDate ? new Date(dto.targetDate) : undefined;
    return this.svc.updateMilestone(milestoneId, dto.name, dto.description, targetDate);
  }

  @Post('milestones/:milestoneId/completion')
  @HttpCode(HttpStatus.OK)
  async completeMilestone(@Param('milestoneId') milestoneId: string) {
    return this.svc.completeMilestone(milestoneId);
  }
}

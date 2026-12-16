import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import type { JwtPayload } from 'jsonwebtoken';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { BusinessPlanOrganizationApplicationService } from '../application/business-plan-organization.application-service';
import { CreatePlanDto, UpdatePlanDto } from './dto/plan.dto';

@Controller()
@UseGuards(RolesGuard)
@Roles('TEAM_MEMBER', 'WORKSPACE_ADMIN')
export class PlansController {
  constructor(private readonly svc: BusinessPlanOrganizationApplicationService) {}

  @Post('plans')
  @HttpCode(HttpStatus.CREATED)
  async createPlan(@Body() dto: CreatePlanDto, @Req() req: Request) {
    const payload = (req as any)['user'] as JwtPayload;
    const workspaceId: string = payload['workspaceId'] as string;
    return this.svc.createPlan(workspaceId, dto.name, dto.goals ?? '', dto.ownerId);
  }

  @Patch('plans/:id')
  async updatePlan(@Param('id') id: string, @Body() dto: UpdatePlanDto) {
    return this.svc.updatePlan(id, dto.name, dto.goals, dto.ownerId, dto.status);
  }

  @Post('plans/:id/archive')
  @HttpCode(HttpStatus.OK)
  async archivePlan(@Param('id') id: string) {
    return this.svc.archivePlan(id);
  }

  @Get('plans')
  async listPlans(@Req() req: Request) {
    const payload = (req as any)['user'] as JwtPayload;
    const workspaceId: string = payload['workspaceId'] as string;
    return this.svc.listPlans(workspaceId);
  }
}

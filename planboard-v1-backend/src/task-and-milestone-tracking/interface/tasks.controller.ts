import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import type { JwtPayload } from 'jsonwebtoken';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { TaskAndMilestoneTrackingApplicationService } from '../application/task-and-milestone-tracking.application-service';
import {
  AssignTaskDto,
  ChangeTaskStatusDto,
  CreateTaskDto,
  LinkTaskToMilestoneDto,
  ListTasksQuery,
  UpdateTaskDto,
} from './dto/task.dto';

@Controller()
@UseGuards(RolesGuard)
@Roles('TEAM_MEMBER', 'WORKSPACE_ADMIN')
export class TasksController {
  constructor(private readonly svc: TaskAndMilestoneTrackingApplicationService) {}

  @Post('tasks')
  @HttpCode(HttpStatus.CREATED)
  async createTask(@Body() dto: CreateTaskDto, @Req() req: Request) {
    const payload = (req as any)['user'] as JwtPayload;
    const workspaceId = payload['workspaceId'] as string;
    const dueDate = dto.dueDate ? new Date(dto.dueDate) : undefined;
    return this.svc.createTask(workspaceId, dto.planId, dto.title, dto.description, dto.assigneeId, dueDate);
  }

  @Get('tasks')
  async listTasks(@Query() query: ListTasksQuery, @Req() req: Request) {
    const payload = (req as any)['user'] as JwtPayload;
    const workspaceId = payload['workspaceId'] as string;
    return this.svc.listTasks(
      workspaceId,
      query.planId,
      query.assigneeId,
      query.milestoneId,
      query.status,
      query.overdueOnly,
      query.pageNumber,
      query.pageSize,
    );
  }

  @Get('tasks/:taskId')
  async getTaskById(@Param('taskId') taskId: string) {
    return this.svc.getTaskById(taskId);
  }

  @Patch('tasks/:taskId')
  async updateTask(@Param('taskId') taskId: string, @Body() dto: UpdateTaskDto) {
    const dueDate = dto.dueDate !== undefined ? (dto.dueDate ? new Date(dto.dueDate) : null) : undefined;
    return this.svc.updateTask(taskId, dto.title, dto.description, dueDate);
  }

  @Put('tasks/:taskId/assignee')
  async assignTask(
    @Param('taskId') taskId: string,
    @Body() dto: AssignTaskDto,
    @Req() req: Request,
  ) {
    const payload = (req as any)['user'] as JwtPayload;
    const workspaceId = payload['workspaceId'] as string;
    return this.svc.assignTask(taskId, dto.assigneeId, workspaceId);
  }

  @Put('tasks/:taskId/status')
  async changeTaskStatus(@Param('taskId') taskId: string, @Body() dto: ChangeTaskStatusDto) {
    return this.svc.changeTaskStatus(taskId, dto.status);
  }

  @Put('tasks/:taskId/milestone')
  async linkTaskToMilestone(@Param('taskId') taskId: string, @Body() dto: LinkTaskToMilestoneDto) {
    return this.svc.linkTaskToMilestone(taskId, dto.milestoneId);
  }
}

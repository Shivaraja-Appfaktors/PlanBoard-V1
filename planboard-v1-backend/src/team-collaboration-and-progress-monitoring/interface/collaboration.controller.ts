import {
  Body,
  Controller,
  Delete,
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
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Request } from 'express';
import { Roles } from '../../auth/roles.decorator';
import { RolesGuard } from '../../auth/roles.guard';
import { CommentTargetType } from '../domain/comment.aggregate';
import { TeamCollaborationApplicationService } from '../application/team-collaboration.application-service';

class SharePlanDto {
  @IsUUID()
  planId: string;

  @IsUUID()
  teamMemberId: string;

  @IsOptional()
  @IsString()
  responsibility?: string;
}

class AssignResponsibilityDto {
  @IsNotEmpty({ message: 'responsibility must not be empty' })
  @IsString()
  responsibility: string;
}

class AddCommentDto {
  @IsEnum(CommentTargetType)
  targetType: CommentTargetType;

  @IsUUID()
  targetId: string;

  @IsUUID()
  planId: string;

  @IsNotEmpty({ message: 'body must not be empty' })
  @IsString()
  body: string;
}

class ListPlanSharesQuery {
  @IsUUID()
  planId: string;
}

class ListCommentsQuery {
  @IsEnum(CommentTargetType)
  targetType: CommentTargetType;

  @IsUUID()
  targetId: string;

  @IsOptional()
  @Type(() => Number)
  @IsPositive()
  pageNumber?: number;

  @IsOptional()
  @Type(() => Number)
  @Min(1)
  pageSize?: number;
}

@Controller()
@UseGuards(RolesGuard)
@Roles('TEAM_MEMBER')
export class CollaborationController {
  constructor(private readonly svc: TeamCollaborationApplicationService) {}

  @Post('plan-shares')
  @HttpCode(HttpStatus.CREATED)
  async sharePlan(@Body() dto: SharePlanDto) {
    return this.svc.sharePlan(dto.planId, dto.teamMemberId, dto.responsibility ?? '');
  }

  @Get('plan-shares')
  async listPlanShares(@Query() query: ListPlanSharesQuery) {
    return this.svc.listPlanShares(query.planId);
  }

  @Delete('plan-shares/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async revokePlanShare(@Param('id') id: string) {
    await this.svc.revokePlanShare(id);
  }

  @Patch('plan-shares/:id/responsibility')
  async assignResponsibility(@Param('id') id: string, @Body() dto: AssignResponsibilityDto) {
    return this.svc.assignResponsibility(id, dto.responsibility);
  }

  @Post('comments')
  @HttpCode(HttpStatus.CREATED)
  async addComment(@Body() dto: AddCommentDto, @Req() req: Request) {
    const user = (req as any)['user'];
    const authorId: string = user?.sub ?? user?.userId ?? '';
    return this.svc.addComment(dto.targetType, dto.targetId, dto.planId, authorId, dto.body);
  }

  @Get('comments')
  async listComments(@Query() query: ListCommentsQuery) {
    return this.svc.listCommentsForTarget(
      query.targetType,
      query.targetId,
      query.pageNumber,
      query.pageSize,
    );
  }
}

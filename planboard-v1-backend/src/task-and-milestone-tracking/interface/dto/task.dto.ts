import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class CreateTaskDto {
  @IsUUID(undefined, { message: 'planIdRequired' })
  planId: string;

  @IsNotEmpty({ message: 'titleRequired' })
  @IsString()
  @MaxLength(200, { message: 'titleMaxLength200' })
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsUUID()
  assigneeId?: string;

  @IsOptional()
  @IsDateString({}, { message: 'dueDateValidDate' })
  dueDate?: string;
}

export class UpdateTaskDto {
  @IsOptional()
  @IsNotEmpty({ message: 'titleNotBlank' })
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsDateString({}, { message: 'dueDateValidDate' })
  dueDate?: string;
}

export class AssignTaskDto {
  @IsUUID(undefined, { message: 'assigneeIdRequired' })
  assigneeId: string;
}

export class ChangeTaskStatusDto {
  @IsIn(['To Do', 'In Progress', 'Done'], { message: 'statusKnownValue' })
  status: string;
}

export class LinkTaskToMilestoneDto {
  @IsUUID(undefined, { message: 'milestoneIdRequired' })
  milestoneId: string;
}

export class ListTasksQuery {
  @IsOptional()
  @IsUUID()
  planId?: string;

  @IsOptional()
  @IsUUID()
  assigneeId?: string;

  @IsOptional()
  @IsUUID()
  milestoneId?: string;

  @IsOptional()
  @IsIn(['To Do', 'In Progress', 'Done'], { message: 'statusKnownValue' })
  status?: string;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  overdueOnly?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  pageNumber?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}

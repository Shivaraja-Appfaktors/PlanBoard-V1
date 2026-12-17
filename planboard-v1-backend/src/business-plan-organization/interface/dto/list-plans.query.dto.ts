import {
  IsEnum,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PlanStatus } from '../../domain/plan-status';

export const MAX_PAGE_SIZE = 50;

export enum SortByField {
  NAME = 'name',
  STATUS = 'status',
  OWNER = 'owner',
}

export class ListPlansQueryDto {
  @IsOptional()
  @IsEnum(PlanStatus, { message: 'statusAllowedValue' })
  status?: PlanStatus;

  @IsOptional()
  @IsUUID(undefined, { message: 'ownerIdInvalid' })
  ownerId?: string;

  @IsOptional()
  @IsEnum(SortByField, { message: 'sortByInvalid' })
  sortBy?: SortByField;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageNumber?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE, { message: 'pageSizeWithinLimit' })
  pageSize?: number = 20;
}

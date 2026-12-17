import { IsInt, IsOptional, IsPositive, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ProgressDashboardQueryDto {
  @IsOptional()
  @IsUUID(undefined, { message: 'planId must be a valid UUID' })
  planId?: string;
}

export class OverdueItemsQueryDto {
  @IsOptional()
  @IsUUID(undefined, { message: 'planId must be a valid UUID' })
  planId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageNumber?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  pageSize?: number;
}

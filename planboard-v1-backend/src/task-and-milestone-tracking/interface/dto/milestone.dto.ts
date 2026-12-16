import {
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class DefineMilestoneDto {
  @IsUUID(undefined, { message: 'planIdRequired' })
  planId: string;

  @IsNotEmpty({ message: 'nameRequired' })
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNotEmpty({ message: 'targetDateRequired' })
  @IsDateString({}, { message: 'targetDateInvalid' })
  targetDate: string;
}

export class UpdateMilestoneDto {
  @IsOptional()
  @IsNotEmpty({ message: 'nameNotBlank' })
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsDateString({}, { message: 'targetDateInvalid' })
  targetDate?: string;
}

export class ListMilestonesQuery {
  @IsOptional()
  @IsUUID()
  planId?: string;

  @IsOptional()
  @IsIn(['Open', 'Completed'], { message: 'statusKnownValue' })
  status?: string;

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

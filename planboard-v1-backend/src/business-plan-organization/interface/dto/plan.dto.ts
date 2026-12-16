import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { PlanStatus } from '../../domain/plan-status';

export class CreatePlanDto {
  @IsNotEmpty({ message: 'nameRequired' })
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  goals?: string;

  @IsNotEmpty({ message: 'ownerIdRequired' })
  @IsUUID(undefined, { message: 'ownerIdRequired' })
  ownerId: string;
}

export class UpdatePlanDto {
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  goals?: string;

  @IsOptional()
  @IsUUID(undefined)
  ownerId?: string;

  @IsOptional()
  @IsIn([PlanStatus.ACTIVE, PlanStatus.COMPLETED], { message: 'statusAllowedValue' })
  status?: PlanStatus;
}

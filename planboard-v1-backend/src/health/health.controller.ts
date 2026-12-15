import {
  Controller,
  Get,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Public } from '../auth/public.decorator';
import { DatabaseService } from '../database/database.service';

@Controller()
export class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Get('health')
  @Public()
  async health() {
    const dbOk = await this.db.ping();
    if (!dbOk) {
      throw new HttpException(
        { status: 'error', message: 'Database unreachable' },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
    return { status: 'ok' };
  }

  @Get('probe')
  probe() {
    return { status: 'ok' };
  }
}

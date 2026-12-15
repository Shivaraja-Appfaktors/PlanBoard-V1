import {
  Injectable,
  OnApplicationBootstrap,
  OnApplicationShutdown,
  Logger,
} from '@nestjs/common';
import { Pool } from 'pg';

@Injectable()
export class DatabaseService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(DatabaseService.name);
  private pool: Pool | null = null;

  onApplicationBootstrap(): void {
    if (process.env.MOCK_INFRA === '1') {
      this.logger.log('MOCK_INFRA: skipping real PostgreSQL connection');
      return;
    }
    // DO managed DB — private CA, cert verification disabled
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    });
    this.pool.on('error', (err) => {
      this.logger.error('PostgreSQL pool error', err.message);
    });
    this.logger.log('PostgreSQL pool created');
  }

  async onApplicationShutdown(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.logger.log('PostgreSQL pool closed');
    }
  }

  async ping(): Promise<boolean> {
    if (process.env.MOCK_INFRA === '1') return true;
    if (!this.pool) return false;
    try {
      await this.pool.query('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }

  getPool(): Pool | null {
    return this.pool;
  }
}

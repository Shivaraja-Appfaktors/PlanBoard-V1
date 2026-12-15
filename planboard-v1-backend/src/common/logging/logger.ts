import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const requestId =
      (req.headers['x-request-id'] as string) ?? uuidv4();
    req.headers['x-request-id'] = requestId;

    const { method, originalUrl } = req;
    const start = Date.now();

    res.on('finish', () => {
      const ms = Date.now() - start;
      this.logger.log(
        JSON.stringify({
          requestId,
          method,
          url: originalUrl,
          statusCode: res.statusCode,
          durationMs: ms,
        }),
      );
    });

    next();
  }
}

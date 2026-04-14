import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import * as Sentry from '@sentry/node';
import { Request, Response } from 'express';

/**
 * Global exception filter.
 * - Captures all unhandled exceptions to Sentry (if DSN is configured).
 * - Returns structured JSON error responses.
 * - Does NOT replace ScenarioService's explicit Sentry captures — those
 *   include richer context (scenario type, metadata). This filter is a
 *   catch-all safety net for unexpected errors outside the scenario flow.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.message
        : 'Internal server error';

    if (status >= 500 && process.env.SENTRY_DSN) {
      Sentry.captureException(exception, {
        tags: { path: req.path, method: req.method },
      });
    }

    this.logger.error(`${req.method} ${req.path} → ${status}: ${message}`);

    res.status(status).json({
      statusCode: status,
      message,
      path: req.path,
      timestamp: new Date().toISOString(),
    });
  }
}

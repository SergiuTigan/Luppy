import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import * as Sentry from '@sentry/nestjs';
import { Request, Response } from 'express';

/**
 * Global exception filter. Shapes every error into the standard envelope:
 *   { statusCode, errorCode, message, correlationId, timestamp }
 *
 * `errorCode` is machine-readable — throw with
 *   `new XException({ message, errorCode: ErrorCode.* })`
 * (from @dobby-pet/shared-types) to set it explicitly.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const correlationId = (request.headers['x-correlation-id'] as string) || 'unknown';

    let statusCode: number;
    let message: string;
    let errorCode: string;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        errorCode = HttpStatus[statusCode] || 'UNKNOWN_ERROR';
      } else if (typeof exceptionResponse === 'object') {
        const resp = exceptionResponse as Record<string, unknown>;
        message = Array.isArray(resp.message)
          ? resp.message.join(', ')
          : (resp.message as string) || exception.message;
        errorCode = (resp.errorCode as string) || HttpStatus[statusCode] || 'UNKNOWN_ERROR';
      } else {
        message = exception.message;
        errorCode = HttpStatus[statusCode] || 'UNKNOWN_ERROR';
      }
    } else {
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'Internal server error';
      errorCode = 'INTERNAL_SERVER_ERROR';

      this.logger.error(
        `Unhandled exception: ${exception instanceof Error ? exception.message : String(exception)}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    // Report server-side failures (5xx) to Sentry; client errors (4xx) are
    // expected validation/permission failures and stay out of Sentry. No-op
    // when SENTRY_DSN is unset (Sentry was never initialised).
    if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      Sentry.captureException(exception, {
        tags: { correlationId },
        contexts: {
          request: { method: request.method, url: request.url },
        },
      });
    }

    const errorResponse = {
      statusCode,
      errorCode,
      message,
      correlationId,
      timestamp: new Date().toISOString(),
    };

    this.logger.warn(
      `[${correlationId}] ${request.method} ${request.url} ${statusCode} - ${message}`,
    );

    response.status(statusCode).json(errorResponse);
  }
}

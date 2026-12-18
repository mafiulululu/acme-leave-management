import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { DomainError } from './errors';

/** The shape every error response takes, so the client can rely on it. */
interface ErrorBody {
  readonly statusCode: number;
  readonly code: string;
  readonly message: string;
  readonly field?: string;
  readonly path: string;
  readonly timestamp: string;
}

/**
 * The `code` for a framework exception.
 *
 * A domain refusal carries its own code; a framework one does not, so it is
 * named by status. That keeps every response on the same vocabulary —
 * `VALIDATION_FAILED` rather than a class name mangled into `UNPROCESSABLEENTITY`.
 */
function httpCode(exception: HttpException): string {
  switch (exception.getStatus()) {
    case HttpStatus.BAD_REQUEST:
      return 'BAD_REQUEST';
    case HttpStatus.UNAUTHORIZED:
      return 'UNAUTHENTICATED';
    case HttpStatus.FORBIDDEN:
      return 'FORBIDDEN';
    case HttpStatus.NOT_FOUND:
      return 'NOT_FOUND';
    case HttpStatus.CONFLICT:
      return 'CONFLICT';
    case HttpStatus.UNPROCESSABLE_ENTITY:
      return 'VALIDATION_FAILED';
    case HttpStatus.SERVICE_UNAVAILABLE:
      return 'SERVICE_UNAVAILABLE';
    default:
      return 'ERROR';
  }
}

/**
 * The one place a status code is chosen for a domain refusal.
 *
 * A `DomainError` carries its own status. Anything else that is not an
 * `HttpException` is a bug: it is logged with its stack and answered 500 with a
 * generic message, so an internal failure never leaks a table name or a query
 * into the response.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  readonly #logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    if (exception instanceof DomainError) {
      response.status(exception.statusCode).json({
        statusCode: exception.statusCode,
        code: exception.code,
        message: exception.message,
        ...(exception.field === undefined ? {} : { field: exception.field }),
        path: request.url,
        timestamp: new Date().toISOString(),
      } satisfies ErrorBody);
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();
      const message = Array.isArray(payload)
        ? payload.join('; ')
        : typeof payload === 'string'
          ? payload
          : ((payload as { message?: string | string[] }).message ?? exception.message);

      response.status(status).json({
        statusCode: status,
        code: httpCode(exception),
        message: Array.isArray(message) ? message.join('; ') : message,
        path: request.url,
        timestamp: new Date().toISOString(),
      } satisfies ErrorBody);
      return;
    }

    this.#logger.error(
      `Unhandled failure on ${request.method} ${request.url}`,
      exception instanceof Error ? exception.stack : String(exception),
    );
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong. Please try again.',
      path: request.url,
      timestamp: new Date().toISOString(),
    } satisfies ErrorBody);
  }
}

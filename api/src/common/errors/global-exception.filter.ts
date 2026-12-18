import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { DomainError } from './domain-errors';
import {
  ErrorPayload,
  GENERIC_FAILURE_CODE,
  GENERIC_FAILURE_MESSAGE,
  GENERIC_FAILURE_STATUS,
  statusForTypedError,
} from './status-map';

/**
 * C-15 — Error Handling. One place where a failure becomes a response.
 *
 * Source: `components.md` C-15 · `component-methods.md` §16 ·
 * `business-logic-model.md` §5.1–§5.5 · SRS §2.1 · NFR-07 · SECURITY-05,
 * SECURITY-15.
 *
 * The five-step algorithm, verbatim from `business-logic-model.md` §5.1:
 *
 *   1. Receive the exception.
 *   2. If it is one of the six typed domain errors, map it to its fixed status
 *      per the §1.2 map.
 *   3. If it is the validation pipe's malformed-input error, answer 422 naming
 *      the field.
 *   4. Otherwise answer a generic failure — the fixed error payload, with no
 *      stack trace, no database message and no internal detail.
 *   5. Write the response. The body is always `{ code, message, field? }`.
 *
 * This filter and the HTTP boundary are the only two places a status code is
 * chosen. No service and no domain rule ever picks one.
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // Step 2 — a typed domain error maps to its fixed status.
    const typedStatus = statusForTypedError(exception);
    if (typedStatus !== undefined) {
      const error = exception as DomainError;
      this.write(response, typedStatus, {
        code: error.code,
        message: error.message,
        ...(error.field !== undefined ? { field: error.field } : {}),
      });
      return;
    }

    // Step 3 — the validation pipe's malformed-input error answers 422 naming
    // the field. NestJS's ValidationPipe raises a BadRequestException by
    // default; the project configures it to raise UnprocessableEntityException,
    // so this branch reads the field out of the pipe's own response body.
    const validation = this.readValidationFailure(exception);
    if (validation !== undefined) {
      this.write(response, HttpStatus.UNPROCESSABLE_ENTITY, validation);
      return;
    }

    // A framework HttpException that is neither of the above — for example a
    // route that does not exist, or a body-parser rejection. Its status is the
    // framework's own and is already an HTTP-level outcome, not a domain one.
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      this.write(response, status, {
        code: this.codeForStatus(status),
        message: this.safeMessageFor(exception, status),
      });
      return;
    }

    // Step 4 — fail closed. The log line carries the detail; the response does
    // not. Never a stack trace, never a database message, never an internal
    // path, never a framework version.
    this.logger.error(
      `Unhandled exception on ${request.method} ${request.url}`,
      exception instanceof Error ? exception.stack : String(exception),
    );
    this.write(response, GENERIC_FAILURE_STATUS, {
      code: GENERIC_FAILURE_CODE,
      message: GENERIC_FAILURE_MESSAGE,
    });
  }

  /** Step 5 — write the response. The body is always `{ code, message, field? }`. */
  private write(response: Response, status: number, payload: ErrorPayload): void {
    response.status(status).json(payload);
  }

  /**
   * Reads the validation pipe's own failure shape into the project's error
   * payload, naming the offending field.
   *
   * The pipe answers with a `message` that is either one string or an array of
   * strings; the first entry is the one that names the field, and the field
   * name is the token before the first space.
   */
  private readValidationFailure(exception: unknown): ErrorPayload | undefined {
    if (!(exception instanceof HttpException)) {
      return undefined;
    }
    if (exception.getStatus() !== HttpStatus.UNPROCESSABLE_ENTITY) {
      return undefined;
    }
    const body = exception.getResponse();
    if (typeof body === 'string' || typeof body !== 'object' || body === null) {
      return undefined;
    }
    const raw = (body as { message?: unknown }).message;
    const messages = Array.isArray(raw) ? raw : typeof raw === 'string' ? [raw] : [];
    const first = messages.find((entry): entry is string => typeof entry === 'string');
    if (first === undefined) {
      return undefined;
    }
    const field = first.split(' ')[0];
    return {
      code: 'VALIDATION_ERROR',
      message: first,
      ...(field.length > 0 ? { field } : {}),
    };
  }

  /** The reason code for a framework status the project did not define itself. */
  private codeForStatus(status: number): string {
    switch (status) {
      case HttpStatus.UNAUTHORIZED:
        return 'UNAUTHENTICATED';
      case HttpStatus.FORBIDDEN:
        return 'FORBIDDEN_ROLE';
      case HttpStatus.NOT_FOUND:
        return 'NOT_FOUND';
      case HttpStatus.CONFLICT:
        return 'CONFLICT';
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return 'VALIDATION_ERROR';
      default:
        return GENERIC_FAILURE_CODE;
    }
  }

  /**
   * The framework's own message, except where that message could carry internal
   * detail — in which case the generic message is used instead.
   */
  private safeMessageFor(exception: HttpException, status: number): string {
    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      return GENERIC_FAILURE_MESSAGE;
    }
    const body = exception.getResponse();
    if (typeof body === 'string') {
      return body;
    }
    const message = (body as { message?: unknown }).message;
    if (typeof message === 'string') {
      return message;
    }
    return exception.message;
  }
}

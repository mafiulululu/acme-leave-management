import { HttpStatus } from '@nestjs/common';
import {
  ConflictError,
  DomainError,
  ForbiddenRoleError,
  NotFoundError,
  UnauthenticatedError,
  UnprocessableError,
  ValidationError,
} from './domain-errors';

/**
 * The typed-error map, fixed once.
 *
 * Source: `component-methods.md` §1.2 · `domain-entities.md` §4.1 ·
 * `business-logic-model.md` §5.2.
 *
 * The 409 is shared by three distinct reasons, and the reason code distinguishes
 * them in the payload. The status is the same because the SRS says so; the
 * reason is different.
 *
 * This map and the HTTP boundary are the only two places a status code is
 * chosen (`components.md` C-15 · `business-logic-model.md` §5.5).
 */
const STATUS_BY_ERROR: ReadonlyMap<new (...args: never[]) => DomainError, HttpStatus> =
  new Map<new (...args: never[]) => DomainError, HttpStatus>([
    [UnauthenticatedError, HttpStatus.UNAUTHORIZED],
    [ForbiddenRoleError, HttpStatus.FORBIDDEN],
    [NotFoundError, HttpStatus.NOT_FOUND],
    [ValidationError, HttpStatus.UNPROCESSABLE_ENTITY],
    [ConflictError, HttpStatus.CONFLICT],
    [UnprocessableError, HttpStatus.UNPROCESSABLE_ENTITY],
  ]);

/** Every typed error this project defines, in the order the map lists them. */
export const TYPED_ERROR_CLASSES = [...STATUS_BY_ERROR.keys()];

/**
 * The fixed status for a typed domain error, or `undefined` when the exception
 * is not one of the six. C-15 uses the undefined case to reach the generic
 * failure.
 */
export function statusForTypedError(exception: unknown): HttpStatus | undefined {
  if (!(exception instanceof DomainError)) {
    return undefined;
  }
  return STATUS_BY_ERROR.get(exception.constructor as new (...args: never[]) => DomainError);
}

/**
 * The generic failure — D-CG-07.
 *
 * The SRS enumerates 401/403/404/409/422 for specified conditions and separately
 * requires that an unhandled error fails closed. The generic failure is the
 * remaining case, and it is the only place a non-enumerated code may appear.
 * `business-logic-model.md` §5.4 records it as a derivation from the fail-closed
 * requirement, not as an approved mapping; the user fixed the literal status and
 * body on 2026-12-17.
 */
export const GENERIC_FAILURE_STATUS = HttpStatus.INTERNAL_SERVER_ERROR;
export const GENERIC_FAILURE_CODE = 'INTERNAL_ERROR';
export const GENERIC_FAILURE_MESSAGE = 'An unexpected error occurred';

/** The error payload — `business-logic-model.md` §5.3. */
export interface ErrorPayload {
  readonly code: string;
  readonly message: string;
  readonly field?: string;
}

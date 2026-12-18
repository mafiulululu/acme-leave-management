import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import { GlobalExceptionFilter } from '../../../src/common/errors/global-exception.filter';
import {
  ConflictError,
  ForbiddenRoleError,
  NotFoundError,
  UnauthenticatedError,
  UnprocessableError,
  ValidationError,
} from '../../../src/common/errors/domain-errors';
import {
  GENERIC_FAILURE_CODE,
  GENERIC_FAILURE_MESSAGE,
  TYPED_ERROR_CLASSES,
  statusForTypedError,
} from '../../../src/common/errors/status-map';

/**
 * Step 6 — API Layer Unit Testing.
 *
 * U-1's own unit tests for C-15. The mapping is a **fixed table**, so its
 * correctness is an example-based assertion per row — which is what
 * `testable-properties-register.md` §4's C-15 marker prescribes: *"The mapping is
 * a fixed table, and a fixed table has no input space to generate over."*
 *
 * Covered: `business-rules.md` §1 row 11 — each of the six typed errors answers
 * its fixed status, and any other exception answers the fixed payload with no
 * stack trace and no database message.
 */
function hostFor(): { host: ArgumentsHost; json: jest.Mock; status: jest.Mock } {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const response = { status } as unknown as Response;
  const request = { method: 'GET', url: '/api/leave-types' };
  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => request,
    }),
  } as unknown as ArgumentsHost;
  return { host, json, status };
}

describe('C-15 — the typed-error map, one assertion per row', () => {
  const cases: Array<[string, Error, number]> = [
    ['UnauthenticatedError', new UnauthenticatedError(), HttpStatus.UNAUTHORIZED],
    ['ForbiddenRoleError', new ForbiddenRoleError(), HttpStatus.FORBIDDEN],
    ['NotFoundError', new NotFoundError(), HttpStatus.NOT_FOUND],
    ['ValidationError', new ValidationError('end_date is required', 'end_date'), 422],
    ['ConflictError', new ConflictError('The request overlaps another', 'OVERLAP'), 409],
    ['UnprocessableError', new UnprocessableError('A comment is required', 'comment'), 422],
  ];

  it.each(cases)('%s answers %i', (_name, error, expected) => {
    expect(statusForTypedError(error)).toBe(expected);
  });

  it('covers all six typed errors the design names', () => {
    expect(TYPED_ERROR_CLASSES).toHaveLength(6);
  });

  it.each(cases)('%s is written with the fixed payload', (_name, error, expected) => {
    const { host, json, status } = hostFor();

    new GlobalExceptionFilter().catch(error, host);

    expect(status).toHaveBeenCalledWith(expected);
    const payload = json.mock.calls[0][0];
    expect(payload).toHaveProperty('code');
    expect(payload).toHaveProperty('message');
    expect(typeof payload.code).toBe('string');
  });
});

describe('C-15 — the field is present only on the 422 cases', () => {
  it('names the offending field on a ValidationError', () => {
    const { host, json } = hostFor();

    new GlobalExceptionFilter().catch(
      new ValidationError('end_date must be on or after start_date', 'end_date'),
      host,
    );

    expect(json.mock.calls[0][0].field).toBe('end_date');
  });

  it('names the offending field on an UnprocessableError', () => {
    const { host, json } = hostFor();

    new GlobalExceptionFilter().catch(
      new UnprocessableError('A comment is required to reject', 'comment'),
      host,
    );

    expect(json.mock.calls[0][0].field).toBe('comment');
  });

  it('omits the field on a 404', () => {
    const { host, json } = hostFor();

    new GlobalExceptionFilter().catch(new NotFoundError(), host);

    expect(json.mock.calls[0][0]).not.toHaveProperty('field');
  });

  it('omits the field on a 409', () => {
    const { host, json } = hostFor();

    new GlobalExceptionFilter().catch(new ConflictError('Overlap', 'OVERLAP'), host);

    expect(json.mock.calls[0][0]).not.toHaveProperty('field');
  });
});

describe('C-15 — the reason code is never a status code', () => {
  it('carries a reason code that is not a number', () => {
    const { host, json } = hostFor();

    new GlobalExceptionFilter().catch(new ConflictError('Overlap', 'OVERLAP'), host);

    const payload = json.mock.calls[0][0];
    expect(typeof payload.code).toBe('string');
    expect(payload.code).toBe('OVERLAP');
  });

  it('distinguishes the three reasons that share the 409', () => {
    const overlap = new ConflictError('Overlap', 'OVERLAP');
    const balance = new ConflictError('Insufficient balance', 'INSUFFICIENT_BALANCE');
    const decided = new ConflictError('Already decided', 'ALREADY_DECIDED');

    expect(statusForTypedError(overlap)).toBe(409);
    expect(statusForTypedError(balance)).toBe(409);
    expect(statusForTypedError(decided)).toBe(409);
    expect(new Set([overlap.code, balance.code, decided.code]).size).toBe(3);
  });
});

describe('C-15 — the validation pipe branch answers 422 naming the field', () => {
  it('reads the pipe failure into the project payload', () => {
    const { host, json, status } = hostFor();
    const pipeError = new HttpException(
      { message: ['end_date must be a valid date', 'reason should not be empty'] },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );

    new GlobalExceptionFilter().catch(pipeError, host);

    expect(status).toHaveBeenCalledWith(422);
    expect(json.mock.calls[0][0]).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'end_date must be a valid date',
      field: 'end_date',
    });
  });

  it('accepts a single-string pipe message', () => {
    const { host, json } = hostFor();
    const pipeError = new HttpException(
      { message: 'start_date must be a valid date' },
      HttpStatus.UNPROCESSABLE_ENTITY,
    );

    new GlobalExceptionFilter().catch(pipeError, host);

    expect(json.mock.calls[0][0].field).toBe('start_date');
  });
});

describe('C-15 — the generic failure fails closed', () => {
  it('answers the fixed status and payload for an unhandled error', () => {
    const { host, json, status } = hostFor();

    new GlobalExceptionFilter().catch(new Error('connection terminated unexpectedly'), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json.mock.calls[0][0]).toEqual({
      code: GENERIC_FAILURE_CODE,
      message: GENERIC_FAILURE_MESSAGE,
    });
  });

  it('leaks no stack trace', () => {
    const { host, json } = hostFor();

    new GlobalExceptionFilter().catch(new Error('boom'), host);

    const body = JSON.stringify(json.mock.calls[0][0]);
    expect(body).not.toContain('at ');
    expect(body).not.toContain('stack');
  });

  it('leaks no database message', () => {
    const { host, json } = hostFor();

    new GlobalExceptionFilter().catch(
      new Error('duplicate key value violates unique constraint "users_email_unique"'),
      host,
    );

    const body = JSON.stringify(json.mock.calls[0][0]);
    expect(body).not.toContain('users_email_unique');
    expect(body).not.toContain('duplicate key');
  });

  it('answers the generic failure for a non-Error throw', () => {
    const { host, json, status } = hostFor();

    new GlobalExceptionFilter().catch('a bare string', host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(json.mock.calls[0][0].code).toBe(GENERIC_FAILURE_CODE);
  });

  it('answers the generic failure for a constraint violation, not a typed error', () => {
    const { host, status } = hostFor();
    const violation = new Error('null value in column "manager_comment" violates not-null constraint');

    new GlobalExceptionFilter().catch(violation, host);

    expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
  });
});

describe('C-15 — a framework HttpException keeps the framework status', () => {
  it('answers 404 for a route that does not exist', () => {
    const { host, json, status } = hostFor();

    new GlobalExceptionFilter().catch(new HttpException('Not Found', HttpStatus.NOT_FOUND), host);

    expect(status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
    expect(json.mock.calls[0][0].code).toBe('NOT_FOUND');
  });

  it('never leaks the framework message on a 5xx', () => {
    const { host, json } = hostFor();

    new GlobalExceptionFilter().catch(
      new HttpException('connect ECONNREFUSED 172.18.0.3:5432', HttpStatus.BAD_GATEWAY),
      host,
    );

    expect(json.mock.calls[0][0].message).toBe(GENERIC_FAILURE_MESSAGE);
  });
});

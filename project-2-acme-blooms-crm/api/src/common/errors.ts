/**
 * The error vocabulary.
 *
 * Every refusal the domain can raise is one of these. The filter in
 * `http-exception.filter.ts` maps them to status codes in one place, so no
 * service or controller picks a number for itself.
 */

export class DomainError extends Error {
  readonly statusCode: number;
  readonly code: string;
  /** The request field the refusal is about, when there is one. */
  readonly field?: string;

  constructor(message: string, statusCode: number, code: string, field?: string) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    if (field !== undefined) {
      this.field = field;
    }
  }
}

/** 400 — the request is well-formed but asks for something the rules forbid. */
export class BadRequestError extends DomainError {
  constructor(message: string, code = 'BAD_REQUEST', field?: string) {
    super(message, 400, code, field);
  }
}

/** 401 — no credential, or one that is not valid. */
export class UnauthenticatedError extends DomainError {
  constructor(message = 'Sign in to continue.') {
    super(message, 401, 'UNAUTHENTICATED');
  }
}

/**
 * 403 — authenticated, but not allowed. Used when a salesperson asks for
 * another salesperson's lead.
 */
export class ForbiddenError extends DomainError {
  constructor(message = 'You do not have access to this lead.') {
    super(message, 403, 'FORBIDDEN');
  }
}

/** 404 — no such lead, or none the caller may see. */
export class NotFoundError extends DomainError {
  constructor(message = 'That lead does not exist.') {
    super(message, 404, 'NOT_FOUND');
  }
}

/** 409 — the request collides with what already exists. */
export class ConflictError extends DomainError {
  constructor(message: string, code = 'CONFLICT', field?: string) {
    super(message, 409, code, field);
  }
}

/** 422 — the input is not valid. */
export class ValidationError extends DomainError {
  constructor(message: string, field?: string, code = 'VALIDATION_FAILED') {
    super(message, 422, code, field);
  }
}

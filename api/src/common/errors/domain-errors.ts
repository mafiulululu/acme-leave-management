/**
 * The six typed domain errors and the base they share.
 *
 * Source: `component-methods.md` §1.1, §1.2 · `domain-entities.md` §4.1, §4.2 ·
 * `business-logic-model.md` §5.2, §5.3.
 *
 * A `DomainError` carries a **reason code** and an optional **field**. The
 * boundary maps the reason code to a status code; the reason code is never a
 * status code. `field` is present only where there is an offending input — the
 * 422 cases — and is absent on a 404 and on a 409.
 *
 * The status each error answers is fixed by the map in `status-map.ts` and is
 * not chosen here, because the status code is never chosen inside a domain rule
 * (`component-methods.md` convention 2).
 */
export abstract class DomainError extends Error {
  /** The reason code — never a status code. */
  abstract readonly code: string;

  /** The offending input, present only on the 422 cases. */
  readonly field?: string;

  protected constructor(message: string, field?: string) {
    super(message);
    this.name = new.target.name;
    if (field !== undefined) {
      this.field = field;
    }
  }
}

/** 401 — no credential, an expired token, bad credentials, an inactive account. */
export class UnauthenticatedError extends DomainError {
  readonly code: string;

  constructor(message = 'Authentication is required.', code = 'UNAUTHENTICATED') {
    super(message);
    this.code = code;
  }
}

/** 403 — a valid token, the wrong role for the route. */
export class ForbiddenRoleError extends DomainError {
  readonly code = 'FORBIDDEN_ROLE';

  constructor(message = 'This role may not perform this action.') {
    super(message);
  }
}

/**
 * 404 — the record belongs to another user or another team, or does not exist.
 * The two are deliberately indistinguishable, so the system does not confirm
 * that the record exists (NFR-13, SR-14).
 */
export class NotFoundError extends DomainError {
  readonly code = 'NOT_FOUND';

  constructor(message = 'The requested record was not found.') {
    super(message);
  }
}

/** 422 — invalid input, naming the bad field (NFR-07). */
export class ValidationError extends DomainError {
  readonly code: string;

  constructor(message: string, field?: string, code = 'VALIDATION_ERROR') {
    super(message, field);
    this.code = code;
  }
}

/**
 * 409 — already decided; self-approval; cancel after a decision; overlap;
 * insufficient balance. Three distinct reasons share this one status, and the
 * reason code distinguishes them in the payload (D-P1-40, SR-04).
 */
export class ConflictError extends DomainError {
  readonly code: string;

  constructor(message: string, code = 'CONFLICT') {
    super(message);
    this.code = code;
  }
}

/** 422 — a rejection with no comment: a missing required field, not a conflict. */
export class UnprocessableError extends DomainError {
  readonly code: string;

  constructor(message: string, field?: string, code = 'UNPROCESSABLE') {
    super(message, field);
    this.code = code;
  }
}

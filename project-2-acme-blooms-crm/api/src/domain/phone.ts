/**
 * Phone normalisation — FR-02.
 *
 * The same Bangladeshi number arrives written many ways. Every one of these is
 * Rina's number and must collapse to a single canonical form before the
 * duplicate check and the database unique index see it:
 *
 *   01711000000
 *   01711-000000
 *   +8801711000000
 *   0088 01711 000000
 *   (0)1711-000000
 */

/** The canonical form: the local 11-digit number beginning `01`. */
export const CANONICAL_PHONE_PATTERN = /^01[3-9]\d{8}$/;

export class InvalidPhoneError extends Error {
  constructor(message = 'Enter a valid Bangladeshi mobile number, for example 01711000000.') {
    super(message);
    this.name = 'InvalidPhoneError';
  }
}

/**
 * Reduce a typed phone number to its canonical local form.
 *
 * Digits, and digits only, survive the first pass; separators, spaces,
 * brackets and a leading `+` are noise the user typed for readability. Then the
 * country code is folded away:
 *
 *   `8801711000000`  → strip `880`, keep the trailing 11 digits
 *   `00881711000000` → strip `00`, then `880`
 *   `88001711000000` → strip `880`, then the redundant trunk `0`
 *   `1711000000`     → the trunk `0` was omitted, restore it
 *
 * Throws `InvalidPhoneError` when the result is not a Bangladeshi mobile
 * number — the caller turns that into a 422 naming the field.
 */
export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, '');

  let local: string;
  if (digits.startsWith('00880')) {
    local = digits.slice(5);
  } else if (digits.startsWith('880')) {
    local = digits.slice(3);
  } else {
    local = digits;
  }

  // A trunk `0` may or may not survive the country code, and a user may omit it.
  if (local.length === 10 && local.startsWith('1')) {
    local = `0${local}`;
  } else if (local.length === 12 && local.startsWith('01')) {
    // `+880 01711 000000` — the country code plus an explicit trunk zero.
    local = local.slice(1);
  }

  if (!CANONICAL_PHONE_PATTERN.test(local)) {
    throw new InvalidPhoneError();
  }
  return local;
}

/** True when the input normalises; never throws. */
export function isValidPhone(input: string): boolean {
  try {
    normalizePhone(input);
    return true;
  } catch {
    return false;
  }
}

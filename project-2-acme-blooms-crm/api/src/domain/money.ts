/**
 * Money — the expected amount in BDT.
 *
 * Amounts are whole taka. There are no poisha in this business and a decimal
 * amount would only invite rounding questions, so the value is an integer
 * everywhere: the API, the database column and the UI.
 */

export const MAX_AMOUNT = 99_999_999;

export class InvalidAmountError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidAmountError';
  }
}

/**
 * Accept the amount as a number or a numeric string and return whole taka.
 *
 * A string is accepted because a form field arrives as one. A fractional value
 * is refused rather than rounded: silently turning ৳50,000.60 into ৳50,000
 * would misreport what the customer was quoted.
 */
export function parseAmount(input: unknown): number {
  const value = typeof input === 'string' ? Number(input.trim()) : input;

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new InvalidAmountError('Enter the expected amount in taka.');
  }
  if (value <= 0) {
    throw new InvalidAmountError('The expected amount must be greater than zero.');
  }
  if (!Number.isInteger(value)) {
    throw new InvalidAmountError('The expected amount must be a whole number of taka.');
  }
  if (value > MAX_AMOUNT) {
    throw new InvalidAmountError(`The expected amount cannot exceed ${MAX_AMOUNT}.`);
  }
  return value;
}

/**
 * Format an amount the way the shop writes it: `৳1,40,000` — the Indian
 * subcontinent's grouping of two digits after the first three.
 */
export function formatBdt(amount: number): string {
  const digits = Math.trunc(Math.abs(amount)).toString();
  if (digits.length <= 3) {
    return `৳${amount < 0 ? '-' : ''}${digits}`;
  }
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `৳${amount < 0 ? '-' : ''}${rest},${lastThree}`;
}

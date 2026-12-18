import { InvalidAmountError, formatBdt, parseAmount } from '../../src/domain/money';

describe('money', () => {
  it('accepts whole taka as a number or a numeric string', () => {
    expect(parseAmount(50_000)).toBe(50_000);
    expect(parseAmount('50000')).toBe(50_000);
    expect(parseAmount(' 50000 ')).toBe(50_000);
  });

  it('refuses zero, negative and non-numeric amounts', () => {
    for (const value of [0, -1, '', 'abc', null, undefined, NaN, Infinity]) {
      expect(() => parseAmount(value)).toThrow(InvalidAmountError);
    }
  });

  it('refuses a fractional amount rather than rounding it away', () => {
    expect(() => parseAmount(50_000.6)).toThrow(InvalidAmountError);
    expect(() => parseAmount('50000.50')).toThrow(InvalidAmountError);
  });

  it('refuses an amount above the ceiling', () => {
    expect(() => parseAmount(100_000_000)).toThrow(InvalidAmountError);
    expect(parseAmount(99_999_999)).toBe(99_999_999);
  });

  it('formats taka the way the shop writes it', () => {
    expect(formatBdt(50_000)).toBe('৳50,000');
    expect(formatBdt(140_000)).toBe('৳1,40,000');
    expect(formatBdt(1_234_567)).toBe('৳12,34,567');
    expect(formatBdt(999)).toBe('৳999');
    expect(formatBdt(0)).toBe('৳0');
  });
});

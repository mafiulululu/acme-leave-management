import { InvalidPhoneError, isValidPhone, normalizePhone } from '../../src/domain/phone';

describe('phone normalisation — FR-02', () => {
  it('collapses every way Rina can be written to one canonical number', () => {
    const forms = [
      '01711000000',
      '01711-000000',
      '+8801711000000',
      '0088 01711 000000',
      '(0)1711-000000',
      '01711 000 000',
      '+880 01711 000000',
      '8801711000000',
      '1711000000',
    ];

    for (const form of forms) {
      expect(normalizePhone(form)).toBe('01711000000');
    }
  });

  it('keeps different customers different', () => {
    expect(normalizePhone('01711000000')).not.toBe(normalizePhone('01711000001'));
  });

  it('accepts every Bangladeshi mobile prefix', () => {
    for (const prefix of ['013', '014', '015', '016', '017', '018', '019']) {
      expect(normalizePhone(`${prefix}12345678`)).toBe(`${prefix}12345678`);
    }
  });

  it('refuses a number that is not a Bangladeshi mobile', () => {
    const invalid = [
      '',
      '12345',
      '0171100000', // ten digits
      '017110000001', // twelve digits
      '0211100000', // a landline, not mobile
      '01111000000', // no such operator prefix
      'abc',
      '+17110000000', // not Bangladesh
    ];

    for (const value of invalid) {
      expect(() => normalizePhone(value)).toThrow(InvalidPhoneError);
      expect(isValidPhone(value)).toBe(false);
    }
  });

  it('reports validity without throwing', () => {
    expect(isValidPhone('01711-000000')).toBe(true);
    expect(isValidPhone('nonsense')).toBe(false);
  });
});

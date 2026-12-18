import { LetterRenderer } from '../../src/letters/letter.renderer';
import {
  decodePdfText,
  shapedCodepoints,
  textOf,
} from './letter-generators';

/**
 * Step 3/6 — Unit + rendering tests for **C-13's rendering half,
 * `LetterRenderer`**.
 *
 * Source: `component-methods.md` §14 · SRS §3.6, §2.3 ·
 * `aidlc-docs/construction/u-7-letters/functional-design/business-logic-model.md`
 * §6 · `…/nfr-requirements/tech-stack-decisions.md` §2 · SR-18, SR-20 · INV-10.
 *
 * These are real renders — the bytes come from pdfkit and the embedded Bangla
 * typeface. The text layer is read back through the PDF's own ToUnicode CMap by
 * `decodePdfText`, and compared with the independent whole-line shaping oracle
 * `shapedCodepoints`.
 */

const renderer = new LetterRenderer();

function latin1(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('latin1');
}

describe('LetterRenderer — the PDF envelope', () => {
  it('returns a LetterPdf with the PDF content type and the locale echoed', async () => {
    const result = await renderer.render('Employee: Rina Akter', 'en');

    expect(result.contentType).toBe('application/pdf');
    expect(result.locale).toBe('en');
    expect(result.bytes).toBeInstanceOf(Uint8Array);
  });

  it('the bytes are a PDF — the header and the trailing EOF marker', async () => {
    const result = await renderer.render('Employee: Rina Akter', 'en');
    const text = latin1(result.bytes);

    expect(text.startsWith('%PDF-')).toBe(true);
    expect(text).toContain('%%EOF');
  });

  it('embeds the Bangla-capable typeface and its ToUnicode map', async () => {
    const result = await renderer.render('রিনা আক্তার', 'bn');
    const text = latin1(result.bytes);

    expect(text).toContain('/FontFile2');
    expect(text).toContain('/ToUnicode');
    expect(text).toContain('Identity-H');
  });

  it('is stateless — two renders of the same body decode to the same text', async () => {
    const body = 'Employee: Rina Akter\nLeave type: Annual Leave';

    const first = await renderer.render(body, 'en');
    const second = await renderer.render(body, 'en');

    expect(decodePdfText(second.bytes)).toEqual(decodePdfText(first.bytes));
    expect(textOf(decodePdfText(first.bytes))).toBe(textOf(shapedCodepoints(body)));
  });
});

describe('LetterRenderer — the text layer round-trips', () => {
  it('renders a Latin line back to its source text', async () => {
    const body = 'Employee: Rina Akter\nLeave type: Annual Leave';
    const result = await renderer.render(body, 'en');

    expect(textOf(decodePdfText(result.bytes))).toContain('Rina Akter');
    expect(textOf(decodePdfText(result.bytes))).toContain('Annual Leave');
    expect(decodePdfText(result.bytes)).toEqual(shapedCodepoints(body));
  });

  it('renders a Bangla name back without losing a conjunct', async () => {
    const body = 'কর্মচারী: রিনা আক্তার';
    const result = await renderer.render(body, 'bn');
    const decoded = decodePdfText(result.bytes);

    // The text layer carries the same code points the typeface shapes for the
    // line — shaping puts vowel signs in visual order, so source substrings are
    // not the assertion; the oracle is.
    expect(decoded).toEqual(shapedCodepoints(body));
    expect(textOf(decoded)).toContain('আক্তার');
    expect(textOf(decoded)).toMatch(/\p{Script=Bengali}/u);
  });

  it('renders a Bangla leave type with the reph conjunct back exactly', async () => {
    // `বার্ষিক` carries the reph (র্) whose glyph has no single source code
    // point; the per-word pdfkit path handed it an empty mapping.
    const body = 'ছুটির ধরন: বার্ষিক ছুটি';
    const result = await renderer.render(body, 'bn');
    const decoded = decodePdfText(result.bytes);

    expect(decoded).toEqual(shapedCodepoints(body));
    expect(decoded.length).toBeGreaterThan(0);
    expect(textOf(decoded)).toMatch(/\p{Script=Bengali}/u);
  });

  it('renders a mixed Latin–Bangla line back exactly', async () => {
    const body = 'Rina Akter বার্ষিক 2028';
    const result = await renderer.render(body, 'en');

    expect(decodePdfText(result.bytes)).toEqual(shapedCodepoints(body));
  });

  it('renders a multi-line letter back exactly — newlines are dropped, fields survive', async () => {
    const body = [
      'Employee: Rina Akter',
      'Leave type: Annual Leave',
      'From 2028-01-05 to 2028-01-09',
      'Total working days: 3',
      'Status: APPROVED',
      'Approved on 2028-01-02',
    ].join('\n');
    const result = await renderer.render(body, 'en');

    expect(decodePdfText(result.bytes)).toEqual(shapedCodepoints(body));
  });

  it('renders a long letter across a page break back exactly', async () => {
    const body = Array.from(
      { length: 90 },
      (_, index) => `Line ${index} রিনা আক্তার`,
    ).join('\n');
    const result = await renderer.render(body, 'bn');
    const decoded = decodePdfText(result.bytes);

    expect(decoded).toEqual(shapedCodepoints(body));
    expect(textOf(decoded)).toContain('Line 0 রিনা আক্তার');
    expect(textOf(decoded)).toContain('Line 89 রিনা আক্তার');
  });
});

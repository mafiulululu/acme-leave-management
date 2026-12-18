import 'reflect-metadata';
import fc from 'fast-check';
import { defineFields, substitute } from '../../src/domain/letter-rules';
import { LetterRenderer } from '../../src/letters/letter.renderer';
import {
  bengaliLetterScenarioArbitrary,
  decodePdfText,
  englishLetterScenarioArbitrary,
  shapedCodepoints,
  textOf,
  type LetterScenario,
} from './letter-generators';

/**
 * Step 17 — the **property-based test** for the one property U-7 owns.
 *
 * Source: `aidlc-docs/construction/testable-properties-register.md` §3.3 ·
 * `components.md` §7.1 SR-18, SR-20, INV-10 · `nfr-requirements.md` §138 ·
 * `nfr-design-patterns.md` §162 · `aidlc-docs/construction/u-7-letters/`.
 *
 * | ID | Component | Property | Category |
 * |---|---|---|---|
 * | **P-7** | **C-13** Letter Rendering | A rendered letter filled from a request renders back to the same fields, including Bangla text | **Round-trip** |
 *
 * **What the round trip is here.** `f` is *fill the template from the request,
 * then render the body to a PDF*; `g` is *read the PDF's own text layer back
 * through its ToUnicode CMap*. The property is `g(f(x)) = shape(f(x))` — the
 * text layer the document carries equals the text the typeface shapes for the
 * filled body, codepoint for codepoint, in both scripts. A glyph whose CMap
 * entry is lost — the defect the per-word pdfkit path caused for Bangla
 * conjuncts — makes `g(f(x))` shorter than the oracle and fails the property.
 *
 * **The oracle is independent of the renderer.** `shapedCodepoints` shapes each
 * source line with the font itself; `decodePdfText` parses the PDF bytes. The
 * renderer's own code is not consulted by either.
 *
 * **PBT-07** — every domain-typed parameter comes from `letter-generators.ts`
 * (which composes `tests/domain/generators.ts`), never from a raw primitive
 * alone for a domain-typed parameter.
 *
 * **PBT-08** — shrinking is `fast-check`'s default and stays enabled.
 *
 * **PBT-10** — this suite **complements** `letter-rules.spec.ts`,
 * `letter.renderer.spec.ts` and `letters.service.spec.ts` and never replaces
 * them: those pin the concrete rules and the exact bytes; this file asserts the
 * round-trip across the input space.
 */

/** `fast-check`'s default run count is 100; the suite keeps it. */
const RUNS = 100;

/** A real render can take a few milliseconds; 100 of them need headroom. */
jest.setTimeout(180_000);

const renderer = new LetterRenderer();

const PLACEHOLDER_SYNTAX = /\{\{[^{}]*\}\}/;

/** Fills the template from the request and renders — the `f` of the property. */
async function renderLetter(scenario: LetterScenario) {
  const fields = defineFields(scenario.request, scenario.balance);
  const body = substitute(scenario.template, fields);
  const letter = await renderer.render(body, scenario.locale);
  return { fields, body, letter };
}

/** The seven rendered field values, in the words the template substitution uses. */
function renderedFieldValues(scenario: LetterScenario): string[] {
  const fields = defineFields(scenario.request, scenario.balance);
  return [
    fields.employeeName,
    fields.leaveType,
    fields.startDate,
    fields.endDate,
    String(fields.totalWorkingDays),
    fields.approvalStatus,
    fields.approvalDate.toISOString().slice(0, 10),
  ];
}

describe('P-7 — C-13 Letter Rendering, a rendered letter renders back to the same fields', () => {
  it('P-7 — an English letter filled from a request renders back to the same text', async () => {
    await fc.assert(
      fc.asyncProperty(englishLetterScenarioArbitrary, async (scenario) => {
        const { body, letter } = await renderLetter(scenario);

        // No placeholder survives substitution (SR-18 · INV-10).
        expect(body).not.toMatch(PLACEHOLDER_SYNTAX);
        // Every one of the seven field values reaches the letter.
        for (const value of renderedFieldValues(scenario)) {
          expect(body).toContain(value);
        }
        // The bytes are a PDF.
        expect(Buffer.from(letter.bytes).toString('latin1').startsWith('%PDF-')).toBe(true);
        // The text layer reads back exactly what the typeface shapes for the body.
        expect(decodePdfText(letter.bytes)).toEqual(shapedCodepoints(body));
      }),
      { numRuns: RUNS },
    );
  });

  it('P-7 — a Bangla letter filled from a request renders back to the same text, including Bangla', async () => {
    await fc.assert(
      fc.asyncProperty(bengaliLetterScenarioArbitrary, async (scenario) => {
        const { body, letter } = await renderLetter(scenario);
        const decoded = decodePdfText(letter.bytes);
        const rendered = textOf(decoded);

        expect(body).not.toMatch(PLACEHOLDER_SYNTAX);
        for (const value of renderedFieldValues(scenario)) {
          expect(body).toContain(value);
        }
        // The Bangla script survives the round trip — no conjunct is lost.
        expect([...rendered].some((character) => /\p{Script=Bengali}/u.test(character))).toBe(
          true,
        );
        expect(decoded).toEqual(shapedCodepoints(body));
        // The employee's Bangla name is present in shaped form.
        expect(decoded).toEqual(
          expect.arrayContaining(shapedCodepoints(scenario.request.employeeName)),
        );
      }),
      { numRuns: RUNS },
    );
  });

  it('P-7 — the round trip loses no character: decoded and oracle lengths agree exactly', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.oneof(englishLetterScenarioArbitrary, bengaliLetterScenarioArbitrary),
        async (scenario) => {
          const { body, letter } = await renderLetter(scenario);
          const decoded = decodePdfText(letter.bytes);
          const expected = shapedCodepoints(body);

          expect(decoded.length).toBe(expected.length);
          expect(decoded).toEqual(expected);
        },
      ),
      { numRuns: RUNS },
    );
  });
});

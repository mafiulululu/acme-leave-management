import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import fc from 'fast-check';
import type {
  LeaveBalanceView,
  LeaveRequest as LetterRequest,
  LeaveTemplate,
  Locale,
} from '../../src/domain/letter-rules';
import { dateRangeArbitrary, oracleWorkingDays } from '../domain/generators';

/**
 * Step 17 — the **letter generators and the PDF text oracle** P-7 needs.
 *
 * Source: `aidlc-docs/construction/testable-properties-register.md` §3.3 (P-7 —
 * C-13 Letter Rendering, **Round-trip**, SR-18, INV-10) ·
 * `.aidlc/…/property-based-testing.md` PBT-05, PBT-07.
 *
 * **Why this file is not a `*.spec.ts`.** The existing Jest `testRegex`
 * (`tests/.*\.spec\.ts$`) does not collect it as a suite; it is the shared,
 * central place the property suite and the renderer spec both import.
 *
 * **The oracle.** `shapedCodepoints` is the independent reference: it shapes
 * each source line with the font the renderer draws with — one run per line,
 * the way the renderer's `features: []` value makes pdfkit shape — and records each glyph's
 * code points at its **first** occurrence, because pdfkit's ToUnicode CMap maps
 * a subset glyph once. `decodePdfText` reads the PDF's own text layer back:
 * it walks the uncompressed objects, parses the `beginbfrange` ToUnicode CMap
 * and maps every content-stream CID through it. A rendered letter round-trips
 * when the two agree — codepoint for codepoint.
 *
 * **The decoder is deliberately independent of the renderer's code** — it
 * re-reads the bytes, it does not call into pdfkit or fontkit's shaping.
 */

/** The glyph shape the oracle reads. `fontkit` ships no TypeScript types. */
export interface LayoutGlyphLike {
  readonly id: number;
  readonly codePoints: number[];
}

/** The narrow font surface the oracle uses. */
export interface FontLike {
  layout(text: string, features?: readonly string[]): { readonly glyphs: LayoutGlyphLike[] };
}

/** The Bangla-capable typeface the renderer embeds — resolved, not hard-coded. */
export const LETTER_FONT_FILE = createRequire(__filename).resolve(
  '@expo-google-fonts/noto-sans-bengali/400Regular/NotoSansBengali_400Regular.ttf',
);

/** The narrowed `fontkit` module the oracle uses — it ships no TypeScript types. */
const fontkitModule = createRequire(__filename)('fontkit') as {
  openSync(path: string): FontLike;
  create(buffer: Uint8Array): FontLike;
};

/** The typeface bytes, read once; each oracle call opens its own font over them. */
const FONT_BYTES = readFileSync(LETTER_FONT_FILE);

/**
 * A fresh font instance for one oracle call.
 *
 * fontkit caches each glyph object by glyph id on the font instance, and the
 * glyph's `codePoints` are fixed when the object is first created. pdfkit opens
 * a new font per rendered document, so a shared oracle font would carry glyph
 * state from one property run into the next — and disagree with the document it
 * is supposed to mirror. Opening a fresh instance per call reproduces the
 * document's own font state from the same starting point.
 */
export function openLetterFont(): FontLike {
  return fontkitModule.create(FONT_BYTES);
}

// ------------------------------------------------------------- the PDF reader

/** Every numbered object body in an uncompressed PDF, in document order. */
function objectsOf(pdf: Uint8Array): Map<number, string> {
  const text = Buffer.from(pdf).toString('latin1');
  const objects = new Map<number, string>();
  const header = /(\d+) 0 obj\n/g;
  let match: RegExpExecArray | null;
  while ((match = header.exec(text)) !== null) {
    const start = match.index + match[0].length;
    const end = text.indexOf('endobj', start);
    objects.set(Number(match[1]), text.slice(start, end));
  }
  return objects;
}

/** The `beginbfrange … endbfrange` array-form ToUnicode map pdfkit writes. */
function parseCMap(text: string): Map<number, number[]> {
  const map = new Map<number, number[]>();
  const range = /<([0-9A-Fa-f]{4})>\s*<([0-9A-Fa-f]{4})>\s*\[([^\]]*)\]/g;
  let match: RegExpExecArray | null;
  while ((match = range.exec(text)) !== null) {
    const low = parseInt(match[1], 16);
    const high = parseInt(match[2], 16);
    const destinations = [...match[3].matchAll(/<([0-9A-Fa-f\s]*)>/g)].map((entry) =>
      entry[1]
        .trim()
        .split(/\s+/)
        .filter((hex) => hex.length > 0)
        .map((hex) => parseInt(hex, 16)),
    );
    for (let offset = 0; offset <= high - low; offset += 1) {
      const destination = destinations[offset];
      if (destination !== undefined) {
        map.set(low + offset, destination);
      }
    }
  }
  return map;
}

/**
 * The PDF's text layer, decoded back to Unicode code points.
 *
 * Every content stream that draws text is walked in document order; every
 * 4-hex-digit CID is mapped through the ToUnicode CMap. A CID the CMap does not
 * map contributes nothing — which is exactly what a dropped glyph looks like.
 */
export function decodePdfText(pdf: Uint8Array): number[] {
  const objects = objectsOf(pdf);
  const cmapObject = [...objects.values()].find((body) => body.includes('begincmap'));
  if (cmapObject === undefined) {
    return [];
  }
  const cmap = parseCMap(cmapObject);
  const streams = [...objects.values()].filter(
    (body) => body.includes(' TJ') || body.includes(' Tj'),
  );
  const cids: number[] = [];
  for (const stream of streams) {
    for (const match of stream.matchAll(/<([0-9A-Fa-f]+)>/g)) {
      const hex = match[1];
      for (let index = 0; index + 4 <= hex.length; index += 4) {
        cids.push(parseInt(hex.slice(index, index + 4), 16));
      }
    }
  }
  return cids.flatMap((cid) => cmap.get(cid) ?? []);
}

/** Code points back to a string. */
export function textOf(codePoints: readonly number[]): string {
  return String.fromCodePoint(...codePoints);
}

// --------------------------------------------------------------- the oracle

/**
 * The code points the text layer must carry for `body`: each line shaped in
 * one run with the same font and the same features object the renderer passes,
 * with each glyph's mapping fixed at its first occurrence (the ToUnicode CMap
 * maps a subset glyph once).
 */
export function shapedCodepoints(body: string, font: FontLike = openLetterFont()): number[] {
  const seen = new Map<number, number[]>();
  const out: number[] = [];
  for (const line of body.split('\n')) {
    if (line === '') {
      continue;
    }
    for (const glyph of font.layout(line, []).glyphs) {
      let codePoints = seen.get(glyph.id);
      if (codePoints === undefined) {
        codePoints = glyph.codePoints;
        seen.set(glyph.id, codePoints);
      }
      out.push(...codePoints);
    }
  }
  return out;
}

// --------------------------------------------------------------- generators

/** The two locales, and no third — SRS §3.6 · D-P1-14. */
export const letterLocaleArbitrary: fc.Arbitrary<Locale> = fc.constantFrom<Locale>('en', 'bn');

/** Realistic employee names in both scripts — Latin and Bangla. */
const EMPLOYEE_NAMES: Record<Locale, readonly string[]> = {
  en: [
    'Rina Akter',
    'Md. Karim Uddin',
    'Nusrat Jahan',
    'Jamil Ahmed',
    'Sumaiya Islam',
    'Rafiqul Islam Bhuiyan',
  ],
  bn: [
    'রিনা আক্তার',
    'মোঃ করিম উদ্দিন',
    'নুসরাত জাহান',
    'জামিল আহমেদ',
    'সুমাইয়া ইসলাম',
    'রফিকুল ইসলাম',
  ],
};

/** The three leave types' names in the locale's script. */
const LEAVE_TYPE_NAMES: Record<Locale, readonly string[]> = {
  en: ['Annual Leave', 'Sick Leave', 'Casual Leave'],
  bn: ['বার্ষিক ছুটি', 'অসুস্থতা ছুটি', 'নৈমিত্তিক ছুটি'],
};

/** The two template bodies the property fills — one per locale, seven placeholders each. */
export const LETTER_TEMPLATE_BODIES: Record<Locale, string> = {
  en: [
    'Leave Approval Letter',
    'Employee: {{employeeName}}',
    'Leave type: {{leaveType}}',
    'From: {{startDate}}',
    'To: {{endDate}}',
    'Total working days: {{totalWorkingDays}}',
    'Status: {{approvalStatus}}',
    'Approved on: {{approvalDate}}',
  ].join('\n'),
  bn: [
    'ছুটির অনুমোদন পত্র',
    'কর্মচারীর নাম: {{employeeName}}',
    'ছুটির ধরন: {{leaveType}}',
    'শুরুর তারিখ: {{startDate}}',
    'শেষ তারিখ: {{endDate}}',
    'মোট কর্মদিবস: {{totalWorkingDays}}',
    'অবস্থা: {{approvalStatus}}',
    'অনুমোদনের তারিখ: {{approvalDate}}',
  ].join('\n'),
};

/** An approval instant inside a realistic window. */
const approvalDateArbitrary: fc.Arbitrary<Date> = fc.date({
  min: new Date('2000-01-01T00:00:00Z'),
  max: new Date('2100-12-31T00:00:00Z'),
});

/** A balance view the letter accepts and no field consumes. */
const balanceViewArbitrary: fc.Arbitrary<Omit<LeaveBalanceView, 'leaveYear'>> = fc
  .tuple(
    fc.constantFrom('annual', 'sick', 'casual'),
    fc.integer({ min: 1, max: 30 }),
    fc.integer({ min: 0, max: 30 }),
  )
  .map(([leaveTypeCode, openingDays, requestedUsed]) => {
    const usedDays = Math.min(openingDays, requestedUsed);
    return {
      leaveTypeCode,
      openingDays,
      usedDays,
      remainingDays: openingDays - usedDays,
    };
  });

/** One generated letter scenario — the request, the balance and the template. */
export interface LetterScenario {
  readonly locale: Locale;
  readonly request: LetterRequest;
  readonly balance: LeaveBalanceView | null;
  readonly template: LeaveTemplate;
}

function scenarioFor(locale: Locale): fc.Arbitrary<LetterScenario> {
  return fc
    .tuple(
      fc.constantFrom(...EMPLOYEE_NAMES[locale]),
      fc.constantFrom(...LEAVE_TYPE_NAMES[locale]),
      dateRangeArbitrary,
      approvalDateArbitrary,
      fc.option(balanceViewArbitrary, { nil: null }),
    )
    .map(([employeeName, leaveType, range, decidedAt, partialBalance]) => ({
      locale,
      request: {
        employeeName,
        leaveType,
        startDate: range.start,
        endDate: range.end,
        workingDays: oracleWorkingDays(range.start, range.end),
        status: 'APPROVED' as const,
        decidedAt,
      },
      balance:
        partialBalance === null
          ? null
          : { ...partialBalance, leaveYear: Number(range.start.slice(0, 4)) },
      template: {
        locale,
        leaveTypeId: null,
        body: LETTER_TEMPLATE_BODIES[locale],
        isActive: true,
      },
    }));
}

/** An English letter scenario. */
export const englishLetterScenarioArbitrary: fc.Arbitrary<LetterScenario> = scenarioFor('en');

/** A Bangla letter scenario. */
export const bengaliLetterScenarioArbitrary: fc.Arbitrary<LetterScenario> = scenarioFor('bn');

/** Both locales, alternating. */
export const letterScenarioArbitrary: fc.Arbitrary<LetterScenario> = fc.oneof(
  englishLetterScenarioArbitrary,
  bengaliLetterScenarioArbitrary,
);

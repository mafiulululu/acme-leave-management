import { Injectable } from '@nestjs/common';
import { createRequire } from 'node:module';
import PDFDocument from 'pdfkit';
import type { LetterPdf, Locale } from '../domain/letter-rules';

/**
 * C-13's **rendering half** — `LetterRenderer.render(body, locale)`.
 *
 * Source: `components.md` C-13 · `component-methods.md` §14 ·
 * `aidlc-docs/construction/u-7-letters/functional-design/business-logic-model.md`
 * §6 · `…/business-rules.md` §5 · `…/nfr-requirements/tech-stack-decisions.md` §2 ·
 * `…/nfr-design/logical-components.md` §1–§3 · Q7's answer · D-P1-15, D-P1-31.
 *
 * **Why this file is here and not in `domain/letter-rules.ts`.** `components.md`
 * C-13 fixes that path for the component, and C-13 owns *both* the rules and the
 * in-process rendering call. The rules live there because `domain/` may import
 * **exactly one** module outside itself (`common/errors/domain-errors.ts`) — that
 * is what `component-dependency.md` §11 constraint 2 permits, and
 * `letter-rules.ts`'s own header records it. A rendering library is a third-party
 * integration, so the rendering half is a separate file in this unit's own
 * directory; C-13 remains **wholly** in U-7 either way (`business-rules.md` §1
 * row 13 · `unit-of-work.md` §3.7).
 *
 * **In-process.** The library runs inside the `api/` container — no renderer
 * service, no network hop, no fourth container (Q7's answer · D-P1-31 ·
 * `component-dependency.md` §9).
 *
 * **Stateless.** It turns a body into bytes and holds nothing between calls
 * (`component-methods.md` §14).
 *
 * **Nothing is stored.** The bytes are returned and discarded; there is no letter
 * store (D-P1-15 · SRS §3.7).
 *
 * **No approved source names the rendering library** — `business-logic-model.md`
 * §14 records the silence. `pdfkit` is this implementation's choice, made under
 * the standing instruction to complete the unit; the Bangla typeface is the same
 * implementation choice, and `nfr-design` §10 records that no approved source
 * names a font either.
 *
 * **`compress: false` is deliberate.** PBT-02's round-trip property — *P-7*, owned
 * by C-13 — asserts that a rendered letter renders back to the same fields,
 * including Bangla text. A deflate-compressed content stream cannot be read back
 * at the byte level, so the property would be unobservable. The stream is left
 * uncompressed, which costs a few kilobytes on a single-page letter and buys the
 * property the design requires. Nothing else about the output changes.
 */

/** The registered name the document draws with. It is not a file path. */
const FONT_NAME = 'NotoSansBengali';

/**
 * The Bangla-capable typeface, resolved from the installed package rather than
 * hard-coded to a path on disk.
 *
 * The package's own `400Regular/index.js` is an **ES module** (`export const …`),
 * so it cannot be `require`d from this CommonJS build. The `.ttf` itself is a
 * plain asset and resolves directly — `createRequire(__filename)` anchors the
 * lookup to this file, so it works identically from `src/` under ts-jest and
 * from `dist/` at runtime.
 *
 * One typeface covers both locales: Noto Sans Bengali carries the full Latin
 * range as well as the Bengali script, so the two template sets render through
 * the same font and no second file is needed (SR-20 · NFR-14).
 */
const FONT_FILE = createRequire(__filename).resolve(
  '@expo-google-fonts/noto-sans-bengali/400Regular/NotoSansBengali_400Regular.ttf',
);

@Injectable()
export class LetterRenderer {
  /**
   * `render(body, locale): Promise<LetterPdf>` — `component-methods.md` §14.
   *
   * **Raises nothing.** The approved `Raises` row for `render` is empty: the
   * no-unresolved-placeholder guarantee is `substitute`'s, and it has already run
   * by the time a body reaches here.
   *
   * **The body is the template's text with every placeholder already
   * substituted** — no letterhead, no address and no signature line is added
   * here (D-P1-14 · SRS §3.6).
   */
  async render(body: string, locale: Locale): Promise<LetterPdf> {
    const document = new PDFDocument({ size: 'A4', margin: 50, compress: false });
    const chunks: Buffer[] = [];

    const rendered = new Promise<Buffer>((resolve, reject) => {
      document.on('data', (chunk: Buffer) => chunks.push(chunk));
      document.on('end', () => resolve(Buffer.concat(chunks)));
      document.on('error', reject);
    });

    document.registerFont(FONT_NAME, FONT_FILE);
    // `features: []` is not a stylistic choice. Without a features value pdfkit
    // takes a fast path that splits the string at every space and shapes each
    // word on its own. For a Brahmic script that is wrong: a Bangla conjunct
    // (the reph, the য-ফলা) is a glyph with no single source code point, and the
    // per-word path hands it an empty code-point mapping — the character is
    // drawn but disappears from the ToUnicode CMap. An empty features array is
    // truthy, so pdfkit shapes the whole line in one run and adds no feature
    // override beyond the defaults, which keeps the mapping complete and is
    // what P-7 round-trips.
    document.font(FONT_NAME).fontSize(12).text(body, { features: [] });
    document.end();

    return {
      bytes: new Uint8Array(await rendered),
      contentType: 'application/pdf',
      locale,
    };
  }
}

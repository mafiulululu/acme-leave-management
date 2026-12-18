import { optionalPositiveInteger, ENV } from './auth.config';

/**
 * The sign-in rate limiter — SECURITY-11.
 *
 * Source: `business-rules.md` §1 row 14 — *"Rate limiting on sign-in, threshold
 * and refusal code not fixed"* · `nfr-requirements.md` §5.5 (SECURITY-11) ·
 * `deployment-architecture.md` §4 — the unit adds **no rate-limiter counter
 * store** · plan §6.7 (the user's approved position).
 *
 * **The threshold and the window are open parameters.** They are read from
 * configuration with **no default**: when unset, the limiter is inert and
 * SECURITY-11 stays recorded as unresolved. Inventing a number would be
 * inventing a security control's value.
 *
 * **There is no store.** The counter is process-local and disappears on
 * restart, which is what *"no store"* means — the unit adds no container, no
 * cache and no configuration value of its own.
 *
 * **The refusal is 401 `UNAUTHENTICATED`, not 429.** The approved error map has
 * no 429 — `status-map.ts`'s `codeForStatus` maps only 401/403/404/409/422 and
 * defaults everything else to `INTERNAL_ERROR`, so a 429 would be mislabelled.
 * 401 is also the only refusal the SRS enumerates for sign-in, and answering it
 * means the limiter does not confirm whether the account exists — which is
 * boundary condition 2's whole point.
 */
export class SignInRateLimiter {
  /** `email|address` → the attempt count and the window's start, in epoch ms. */
  readonly #attempts = new Map<string, { count: number; windowStart: number }>();

  readonly #threshold: number | undefined;
  readonly #windowMs: number | undefined;

  constructor() {
    this.#threshold = optionalPositiveInteger(ENV.RATE_LIMIT_THRESHOLD);
    // The variable is named in SECONDS and the field is in MILLISECONDS. Reading
    // the seconds straight into the millisecond field made a 60-second window
    // expire after 60 milliseconds, so a slow sign-in attempt — one that spends
    // real time in scrypt — never accumulated and the limiter never tripped.
    const windowSeconds = optionalPositiveInteger(ENV.RATE_LIMIT_WINDOW_SECONDS);
    this.#windowMs = windowSeconds === undefined ? undefined : windowSeconds * 1000;
  }

  /** `true` when both parameters are configured; `false` means the limiter is inert. */
  get enabled(): boolean {
    return this.#threshold !== undefined && this.#windowMs !== undefined;
  }

  /**
   * Record one attempt and answer whether it is **over** the threshold.
   *
   * Called **before** the credential is checked, so a refused attempt never
   * reaches the account lookup and never learns whether the email exists.
   */
  exceeds(email: string, clientAddress: string, now: number = Date.now()): boolean {
    if (this.#threshold === undefined || this.#windowMs === undefined) {
      return false;
    }

    this.#evictExpired(now);

    const key = `${email.toLowerCase()}|${clientAddress}`;
    const entry = this.#attempts.get(key);
    if (entry === undefined || now - entry.windowStart >= this.#windowMs) {
      this.#attempts.set(key, { count: 1, windowStart: now });
      return false;
    }

    entry.count += 1;
    return entry.count > this.#threshold;
  }

  /**
   * Drop the caller's counter after a **successful** sign-in, so a legitimate
   * user who mistyped a password is not locked out by their own retries.
   */
  reset(email: string, clientAddress: string): void {
    this.#attempts.delete(`${email.toLowerCase()}|${clientAddress}`);
  }

  /**
   * Evict windows that have elapsed.
   *
   * Without this the map would grow for the lifetime of the process — an
   * unbounded in-memory store, which is a defect the "no store" decision does
   * not license. The sweep runs on each attempt, so the map stays bounded by
   * the number of distinct keys seen inside one window.
   */
  #evictExpired(now: number): void {
    if (this.#windowMs === undefined) {
      return;
    }
    for (const [key, entry] of this.#attempts) {
      if (now - entry.windowStart >= this.#windowMs) {
        this.#attempts.delete(key);
      }
    }
  }
}

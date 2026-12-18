/**
 * The Acme Blooms mark.
 *
 * A single bloom drawn from four petals around a centre, with a leaf on the
 * stem. It is geometry, not a stock flower: it scales cleanly from a 20px
 * favicon to the login page's 96px watermark, and it is the same shape the
 * brand colour is built around.
 */

export function BloomMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label="Acme Blooms"
      className={className}
    >
      {/* The four outer petals. */}
      <path d="M24 4C27 9 27 15 24 20C21 15 21 9 24 4Z" fill="currentColor" />
      <path d="M24 44C27 39 27 33 24 28C21 33 21 39 24 44Z" fill="currentColor" opacity="0.72" />
      <path d="M4 24C9 21 15 21 20 24C15 27 9 27 4 24Z" fill="currentColor" opacity="0.72" />
      <path d="M44 24C39 21 33 21 28 24C33 27 39 27 44 24Z" fill="currentColor" opacity="0.72" />
      {/* The four inner petals, rotated 45 degrees. */}
      <path
        d="M10.5 10.5C15.5 11.5 19.5 15 21 19.5C16.5 19 12.5 15.5 10.5 10.5Z"
        fill="currentColor"
        opacity="0.9"
      />
      <path
        d="M37.5 10.5C36.5 15.5 33 19.5 28.5 21C29 16.5 32.5 12.5 37.5 10.5Z"
        fill="currentColor"
        opacity="0.9"
      />
      <path
        d="M10.5 37.5C11.5 32.5 15 28.5 19.5 27C19 31.5 15.5 35.5 10.5 37.5Z"
        fill="currentColor"
        opacity="0.55"
      />
      <path
        d="M37.5 37.5C32.5 36.5 28.5 33 27 28.5C31.5 29 35.5 32.5 37.5 37.5Z"
        fill="currentColor"
        opacity="0.55"
      />
      {/* The centre. */}
      <circle cx="24" cy="24" r="3.2" fill="var(--ivory-50)" />
    </svg>
  );
}

/** The mark plus the wordmark, for the sidebar and the login page. */
export function Brand({
  size = 28,
  tone = 'forest',
  subtitle = 'Leads & Pipeline',
}: {
  size?: number;
  tone?: 'forest' | 'light';
  subtitle?: string;
}) {
  return (
    <span className="brand">
      <span className="brand-mark" style={{ color: tone === 'light' ? '#fff' : 'var(--forest-600)' }}>
        <BloomMark size={size} />
      </span>
      <span className="brand-text">
        <span className="brand-name display">Acme Blooms</span>
        <span className="brand-sub">{subtitle}</span>
      </span>
    </span>
  );
}

/**
 * A large, very faint bloom for the login page — it fills the empty half of
 * the screen with the brand without competing with the form.
 */
export function BloomWatermark() {
  return (
    <div className="watermark" aria-hidden>
      <BloomMark size={520} />
    </div>
  );
}

import type { JSX } from 'react';

/** A failure or an outcome the user has to read. */
export function Notice({
  kind = 'error',
  testId,
  children,
}: {
  kind?: 'error' | 'success' | 'info';
  /** Optional stable hook, e.g. `field-error` for a refusal beside the form. */
  testId?: string;
  children: React.ReactNode;
}): JSX.Element | null {
  if (children === null || children === undefined || children === '') {
    return null;
  }
  return (
    <p
      className={`notice notice-${kind}`}
      role={kind === 'error' ? 'alert' : 'status'}
      data-testid={testId}
    >
      {children}
    </p>
  );
}

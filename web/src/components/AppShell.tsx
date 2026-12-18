'use client';

import type { JSX } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from '@/lib/session';
import { roleLabel } from '@/lib/format';

interface NavItem {
  href: string;
  label: string;
}

const EMPLOYEE_NAV: NavItem[] = [
  { href: '/requests', label: 'My requests' },
  { href: '/requests/new', label: 'New request' },
  { href: '/balances', label: 'My balances' },
];

const MANAGER_NAV: NavItem[] = [
  { href: '/manager', label: 'Team requests' },
  { href: '/requests', label: 'My requests' },
  { href: '/requests/new', label: 'New request' },
  { href: '/balances', label: 'My balances' },
];

const HR_NAV: NavItem[] = [
  { href: '/hr', label: 'All requests' },
  { href: '/hr/balances', label: 'All balances' },
];

/** One line icon per destination, drawn in the link's own text colour. */
const NAV_ICONS: Record<string, JSX.Element> = {
  '/requests': (
    <svg
      className="nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M8 6h13M8 12h13M8 18h13" />
      <path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" />
    </svg>
  ),
  '/requests/new': (
    <svg
      className="nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  ),
  '/balances': (
    <svg
      className="nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3v9h9" />
    </svg>
  ),
  '/manager': (
    <svg
      className="nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  '/hr': (
    <svg
      className="nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M8 13h8M8 17h5" />
    </svg>
  ),
  '/hr/balances': (
    <svg
      className="nav-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 20h16" />
      <rect x="5.5" y="11" width="3.5" height="6" rx="1" />
      <rect x="10.25" y="7" width="3.5" height="10" rx="1" />
      <rect x="15" y="13" width="3.5" height="4" rx="1" />
    </svg>
  ),
};

/** The name the top bar shows for the route being read. */
function contextFor(pathname: string): string {
  if (pathname === '/requests/new') return 'New request';
  if (pathname.startsWith('/requests/')) return 'Request detail';
  if (pathname === '/requests') return 'My requests';
  if (pathname === '/balances') return 'My balances';
  if (pathname.startsWith('/manager/')) return 'Review a team request';
  if (pathname === '/manager') return 'Team requests';
  if (pathname === '/hr/balances') return 'All balances';
  if (pathname.startsWith('/hr/')) return 'Request record';
  if (pathname === '/hr') return 'All requests';
  return 'Leave Management';
}

/** Up to two initials for the avatar, from the name the session carries. */
function initialsOf(fullName: string): string {
  const words = fullName
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  if (words.length === 0) {
    return 'AT';
  }
  const first = words[0].charAt(0);
  const last = words.length > 1 ? words[words.length - 1].charAt(0) : '';
  return `${first}${last}`.toUpperCase();
}

/**
 * The frame every page sits in: a sidebar carrying the links the role admits and
 * a top bar carrying where the user is and the sign-out control.
 *
 * The link set follows the API's route-role map. An employee and a manager share
 * the employee surfaces (`EMPLOYEE` and `MANAGER` are both declared on them),
 * while `/manager/...` is manager-only and `/hr/...` is HR-officer-only — so the
 * links are a mirror of what the server would accept, and nothing more.
 *
 * Signed out — the sign-in page, or the instant before a stored session has been
 * read — there is no chrome at all and the page fills the viewport.
 */
export function AppShell({ children }: { children: React.ReactNode }): JSX.Element {
  const { user, signOut } = useSession();
  const pathname = usePathname();

  if (user === null) {
    return <main className="shell-public">{children}</main>;
  }

  const nav =
    user.role === 'MANAGER' ? MANAGER_NAV : user.role === 'HR_OFFICER' ? HR_NAV : EMPLOYEE_NAV;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-mark" aria-hidden="true">
            AT
          </span>
          <span className="brand-text">
            <span className="shell-title">Acme Textiles</span>
            <span className="shell-subtitle">Leave Management</span>
          </span>
        </div>

        <span className="sidebar-section">Workspace</span>

        <nav className="sidebar-nav" aria-label="Primary">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={pathname === item.href ? 'nav-link nav-link-active' : 'nav-link'}
              aria-current={pathname === item.href ? 'page' : undefined}
            >
              {NAV_ICONS[item.href]}
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-user">
          <span className="avatar" aria-hidden="true">
            {initialsOf(user.fullName)}
          </span>
          <span className="user-meta">
            <span className="shell-name">{user.fullName}</span>
            <span className="shell-role">{roleLabel(user.role)}</span>
          </span>
        </div>
      </aside>

      <div className="shell-body">
        <header className="shell-topbar">
          <span className="shell-context">{contextFor(pathname)}</span>
          <div className="shell-user">
            <div className="topbar-user">
              <span className="avatar" aria-hidden="true">
                {initialsOf(user.fullName)}
              </span>
              <span className="user-meta">
                <span className="shell-name">{user.fullName}</span>
                <span className="shell-role">{roleLabel(user.role)}</span>
              </span>
            </div>
            <button
              type="button"
              className="button button-quiet"
              data-testid="auth-signout-button"
              onClick={() => void signOut()}
            >
              Sign out
            </button>
          </div>
        </header>

        <main className="shell-main">{children}</main>
      </div>
    </div>
  );
}

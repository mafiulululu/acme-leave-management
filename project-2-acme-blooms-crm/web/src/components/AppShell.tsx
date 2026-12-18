'use client';

/**
 * The application shell — the sidebar on desktop, a top bar on mobile.
 *
 * It renders the navigation and the signed-in user; the page's own content is
 * passed in. Keeping it a shell rather than a layout means every screen gets
 * the same chrome without each one re-declaring it.
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Users, Plus, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Brand } from './Brand';
import { useSession } from '@/lib/session';
import { initials } from '@/lib/format';

const NAV = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/leads', label: 'Leads', icon: Users },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { actor, loading, signOut } = useSession();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="shell-loading">
        <div className="skeleton" style={{ width: 200, height: 28 }} />
        <div className="skeleton" style={{ width: '100%', height: 320, marginTop: 24 }} />
      </div>
    );
  }

  if (actor === null) {
    // The session provider is already redirecting; render nothing rather than
    // flashing the chrome for a split second.
    return null;
  }

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="shell">
      {/* The mobile top bar. */}
      <header className="mobile-bar">
        <Link href="/" onClick={() => setMenuOpen(false)}>
          <Brand size={24} subtitle="CRM" />
        </Link>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        >
          {menuOpen ? <Menu size={20} /> : <Menu size={20} />}
        </button>
      </header>

      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-top">
          <Link href="/" className="sidebar-brand" onClick={() => setMenuOpen(false)}>
            <Brand />
          </Link>
          <button
            type="button"
            className="btn btn-ghost btn-sm sidebar-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <Link
          href="/leads/new"
          className="btn btn-primary sidebar-cta"
          onClick={() => setMenuOpen(false)}
        >
          <Plus size={16} aria-hidden />
          New lead
        </Link>

        <nav className="sidebar-nav" aria-label="Main">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`nav-item ${isActive(href) ? 'nav-item-active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Icon size={18} aria-hidden />
              {label}
            </Link>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="user">
            <span className="avatar" aria-hidden>
              {initials(actor.name)}
            </span>
            <span className="grow">
              <span className="user-name">{actor.name}</span>
              <span className="user-role">{actor.role === 'OWNER' ? 'Owner' : 'Salesperson'}</span>
            </span>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void signOut()}>
            <LogOut size={15} aria-hidden />
            <span className="hide-sm">Sign out</span>
          </button>
        </div>
      </aside>

      {menuOpen && (
        <button
          type="button"
          className="scrim"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <main className="shell-main">{children}</main>
    </div>
  );
}

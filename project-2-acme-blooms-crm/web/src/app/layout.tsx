import type { Metadata, Viewport } from 'next';
import { Fraunces, Inter } from 'next/font/google';
import './globals.css';
import './components.css';
import { SessionProvider } from '@/lib/session';
import { ToastProvider } from '@/lib/toast';

/**
 * Two families, loaded once at the root:
 *
 *   Fraunces — the display face. An old-style serif with soft, slightly
 *              irregular letterforms that read as "botanical" rather than
 *              "corporate". Used for headings and the taka amounts.
 *   Inter    — everything else. Neutral and legible at small sizes, which is
 *              what a data table needs.
 */
const display = Fraunces({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-display-loaded',
  display: 'swap',
});

const sans = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans-loaded',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Acme Blooms — Leads & Pipeline',
  description:
    'Every enquiry in one place, with someone in charge of each, and the money the shop expects to see.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#214634',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <SessionProvider>
          <ToastProvider>{children}</ToastProvider>
        </SessionProvider>
      </body>
    </html>
  );
}

import type { JSX } from 'react';
import type { Metadata } from 'next';
import { SessionProvider } from '@/lib/session';
import { AppShell } from '@/components/AppShell';
import './globals.css';

export const metadata: Metadata = {
  title: 'Acme Textiles — Leave Management',
  description: 'Project 1 — Leave Management (Acme Textiles).',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          <AppShell>{children}</AppShell>
        </SessionProvider>
      </body>
    </html>
  );
}

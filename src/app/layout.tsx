import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { THEME_INIT_SCRIPT } from '@/data/theme-store';
import { AppShell } from '@/features/shell/AppShell';
import { Providers } from './providers';
import './globals.css';

// Inter 400, 500 and 600 are the only weights the design uses.
const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'Team Planner', template: '%s · Team Planner' },
  description: 'Plan personal and team tasks in one place.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // The theme is set on <html> by the script below before the page is drawn, so the server's
    // HTML and the browser's differ in that one attribute on purpose.
    <html lang="en" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}

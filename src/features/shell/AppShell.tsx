import type { ReactNode } from 'react';
import { MobileHeader } from './MobileHeader';
import { Sidebar } from './Sidebar';

/**
 * The frame around every page: navigation (a top bar on phones, a rail or sidebar on larger
 * screens) and the main content area, centred and no wider than 960px.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh md:flex">
      <a
        href="#main"
        className="focus:bg-surface focus:text-button sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-70 focus:rounded-sm focus:px-3 focus:py-2 focus:shadow-md"
      >
        Skip to content
      </a>
      <MobileHeader />
      <Sidebar />
      <main id="main" className="min-w-0 flex-1 px-4 pt-5 pb-28 md:px-6 md:pt-8 md:pb-12 lg:px-10">
        <div className="mx-auto flex w-full max-w-240 flex-col gap-5">{children}</div>
      </main>
    </div>
  );
}

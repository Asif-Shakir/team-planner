import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { UserProfile } from './UserProfile';

/**
 * The bar across the top of every page, on every screen size: the app on the left; the theme
 * switch and who is signed in on the right. It stays in view while the page scrolls.
 */
export function AppHeader() {
  return (
    <header className="border-border bg-surface sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b pr-3 pl-4 md:pr-5">
      <div className="flex min-w-0 items-center gap-2.5">
        <Logo className="shrink-0" />
        <span className="text-section-title truncate tracking-[-0.01em]">Team Planner</span>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <ThemeToggle />
        <span aria-hidden="true" className="bg-border h-6 w-px" />
        <UserProfile />
      </div>
    </header>
  );
}

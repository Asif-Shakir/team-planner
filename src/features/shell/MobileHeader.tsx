'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Avatar } from '@/components/ui/Avatar';
import { segmentClasses, segmentedTrackClasses } from '@/components/ui/SegmentedControl';
import { WORKSPACE_IDS, WORKSPACE_LABELS } from '@/domain/workspace';
import { WORKSPACE_META } from '@/features/tasks/workspace-meta';
import { Logo } from './Logo';

/**
 * Navigation on phones: a 56px app bar, then a full width switch between the two workspaces.
 * The switch is a pair of links, so each workspace keeps its own address. Hidden from tablets up.
 */
export function MobileHeader() {
  const pathname = usePathname();

  return (
    <header className="md:hidden">
      <div className="border-border bg-surface flex h-14 items-center justify-between border-b pr-3.5 pl-4">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="text-section-title tracking-[-0.01em]">Team Planner</span>
        </div>
        <Avatar initials="SR" />
      </div>

      <nav aria-label="Workspaces" className="border-border bg-surface border-b px-4 py-3">
        <div className={segmentedTrackClasses('lg')}>
          {WORKSPACE_IDS.map((workspaceId) => {
            const { href, Icon } = WORKSPACE_META[workspaceId];
            const active = pathname === href;
            return (
              <Link
                key={workspaceId}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={segmentClasses(active, 'lg')}
              >
                <Icon aria-hidden="true" />
                {WORKSPACE_LABELS[workspaceId]}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { segmentClasses, segmentedTrackClasses } from '@/components/ui/SegmentedControl';
import { WORKSPACE_IDS, WORKSPACE_LABELS } from '@/domain/workspace';
import { WORKSPACE_META } from '@/features/tasks/workspace-meta';

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Workspaces" className="border-border bg-surface border-b px-4 py-3 md:hidden">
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
  );
}

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CircleArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { segmentClasses, segmentedTrackClasses } from '@/components/ui/SegmentedControl';
import { TASK_LIMIT } from '@/domain/task-limit';
import { WORKSPACE_IDS, WORKSPACE_LABELS } from '@/domain/workspace';
import { useUpgrade } from '@/features/tasks/UpgradeProvider';
import { WORKSPACE_META } from '@/features/tasks/workspace-meta';
import { useCurrentWorkspace } from './useCurrentWorkspace';

export function MobileNav() {
  const pathname = usePathname();
  const current = useCurrentWorkspace();
  const { openUpgrade } = useUpgrade();

  return (
    <div className="border-border bg-surface flex flex-col gap-3 border-b px-4 py-3 md:hidden">
      <nav aria-label="Workspaces">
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

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <span className="text-body-sm text-text font-semibold">Free plan</span>
          <span className="text-label text-text-secondary font-normal">
            Up to {TASK_LIMIT} tasks in each workspace.
          </span>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={<CircleArrowUp aria-hidden="true" />}
          onClick={() => openUpgrade(current)}
          className="shrink-0"
        >
          Upgrade plan
        </Button>
      </div>
    </div>
  );
}

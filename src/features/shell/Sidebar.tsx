'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CircleArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { Tooltip } from '@/components/ui/Tooltip';
import { TASK_LIMIT } from '@/domain/task-limit';
import { WORKSPACE_IDS, WORKSPACE_LABELS, type WorkspaceId } from '@/domain/workspace';
import { useWorkspaceTasks } from '@/features/tasks/hooks/useWorkspaceTasks';
import { useUpgrade } from '@/features/tasks/UpgradeProvider';
import { WORKSPACE_META } from '@/features/tasks/workspace-meta';

/**
 * Navigation on tablet and desktop, under the header. One element that changes shape instead of
 * two copies: a 72px icon rail on tablets (labels become tooltips, counts become a small badge,
 * the plan card becomes an upgrade button) and a 240px sidebar with labels, counts and the plan
 * card from 1024px up. Hidden on phones, where MobileNav takes over.
 */
export function Sidebar() {
  const pathname = usePathname();
  const { openUpgrade } = useUpgrade();
  // The plan card upgrades the workspace being viewed. Elsewhere it falls back to Personal.
  const current = WORKSPACE_IDS.find((id) => WORKSPACE_META[id].href === pathname) ?? 'personal';

  return (
    <aside className="border-border bg-surface-subtle sticky top-14 hidden h-[calc(100dvh-3.5rem)] shrink-0 flex-col gap-6 border-r px-3 pt-5 pb-3 md:flex md:w-18 lg:w-60">
      <nav aria-label="Workspaces" className="flex flex-col gap-0.5">
        <span className="text-overline text-text-tertiary hidden px-2.5 pb-1.5 uppercase lg:block">
          Workspaces
        </span>
        {WORKSPACE_IDS.map((workspaceId) => (
          <NavItem
            key={workspaceId}
            workspaceId={workspaceId}
            active={pathname === WORKSPACE_META[workspaceId].href}
          />
        ))}
      </nav>

      {/* The plan. A card on desktop; on the rail only the upgrade button, as an icon. */}
      <div className="border-border bg-surface lg:bg-surface mt-auto flex flex-col gap-0.5 md:items-center md:border-0 md:bg-transparent lg:items-stretch lg:rounded-md lg:border lg:p-3">
        <span className="text-body-sm text-text hidden font-semibold lg:block">Free plan</span>
        <span className="text-label text-text-secondary hidden font-normal lg:block">
          Up to {TASK_LIMIT} tasks in each workspace.
        </span>
        <Tooltip
          label="Upgrade plan"
          side="right"
          className="lg:w-full"
          bubbleClassName="lg:hidden"
        >
          <Button
            variant="secondary"
            size="sm"
            icon={<CircleArrowUp aria-hidden="true" />}
            onClick={() => openUpgrade(current)}
            className="md:size-10 md:px-0 lg:mt-2.5 lg:h-8 lg:w-full lg:px-3"
          >
            <span className="sr-only lg:not-sr-only">Upgrade plan</span>
          </Button>
        </Tooltip>
      </div>
    </aside>
  );
}

function NavItem({ workspaceId, active }: { workspaceId: WorkspaceId; active: boolean }) {
  const { href, Icon } = WORKSPACE_META[workspaceId];
  const label = WORKSPACE_LABELS[workspaceId];
  const { status, count } = useWorkspaceTasks(workspaceId);
  // Until the tasks have loaded the real number is unknown, so show a dash, never a wrong 0.
  const used = status === 'ready' ? String(count) : '–';

  return (
    <Tooltip
      label={`${label} · ${used} of ${TASK_LIMIT} tasks`}
      side="right"
      className="w-full"
      bubbleClassName="lg:hidden"
    >
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'text-button relative flex h-9 w-full items-center gap-2.5 rounded-sm px-2.5 transition-colors duration-120 md:justify-center lg:justify-start',
          active
            ? 'bg-primary-subtle text-primary-text'
            : 'text-text-secondary hover:bg-sunken hover:text-text',
        )}
      >
        <Icon
          aria-hidden="true"
          className={cn('size-4.5 shrink-0', active ? 'text-primary' : 'text-text-tertiary')}
        />
        <span className="sr-only lg:not-sr-only lg:flex-1">{label}</span>
        <span
          className={cn(
            'text-label hidden font-normal tabular-nums lg:inline',
            active ? 'text-primary-text' : 'text-text-tertiary',
          )}
        >
          {used}/{TASK_LIMIT}
        </span>
        {/* On the rail the count is a small badge on the icon. */}
        <span
          aria-hidden="true"
          className="border-border bg-surface text-text-secondary absolute top-0.5 right-1.5 min-w-4 rounded-full border px-1 text-center text-[10px] leading-3.5 font-semibold tabular-nums lg:hidden"
        >
          {used}
        </span>
      </Link>
    </Tooltip>
  );
}

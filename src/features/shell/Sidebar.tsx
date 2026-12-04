'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CircleArrowUp } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { Tooltip } from '@/components/ui/Tooltip';
import { TASK_LIMIT } from '@/domain/task-limit';
import { WORKSPACE_IDS, WORKSPACE_LABELS, type WorkspaceId } from '@/domain/workspace';
import { useWorkspaceTasks } from '@/features/tasks/hooks/useWorkspaceTasks';
import { useUpgrade } from '@/features/tasks/UpgradeProvider';
import { WORKSPACE_META } from '@/features/tasks/workspace-meta';
import { Logo } from './Logo';

/**
 * Navigation on tablet and desktop. One element that changes shape instead of two copies:
 * a 72px icon rail on tablets (labels become tooltips, counts become a small badge) and a
 * 240px sidebar with labels, counts and the plan card from 1024px up. Hidden on phones,
 * where MobileHeader takes over.
 */
export function Sidebar() {
  const pathname = usePathname();
  const { openUpgrade } = useUpgrade();
  // The plan card upgrades the workspace being viewed. Elsewhere it falls back to Personal.
  const current = WORKSPACE_IDS.find((id) => WORKSPACE_META[id].href === pathname) ?? 'personal';

  return (
    <aside className="border-border bg-surface-subtle sticky top-0 hidden h-dvh shrink-0 flex-col gap-6 border-r px-3 pt-4 pb-3 md:flex md:w-18 lg:w-60">
      <div className="flex h-9 items-center gap-2.5 px-2 md:justify-center lg:justify-start">
        <Logo className="shrink-0" />
        <span className="hidden text-[15px] leading-5 font-semibold tracking-[-0.01em] lg:inline">
          Team Planner
        </span>
      </div>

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

      <div className="mt-auto flex flex-col gap-3">
        <div className="border-border bg-surface hidden flex-col gap-0.5 rounded-md border p-3 lg:flex">
          <span className="text-body-sm text-text font-semibold">Free plan</span>
          <span className="text-label text-text-secondary font-normal">
            Up to {TASK_LIMIT} tasks in each workspace.
          </span>
          <Button
            variant="secondary"
            size="sm"
            icon={<CircleArrowUp aria-hidden="true" />}
            onClick={() => openUpgrade(current)}
            className="mt-2.5 w-full"
          >
            Upgrade plan
          </Button>
        </div>

        {/* Who is signed in. There are no accounts in this app, so this is not a menu. */}
        <div className="border-border flex items-center gap-2.5 border-t p-2 pt-3 md:justify-center lg:justify-start">
          <Avatar initials="SR" />
          <span className="min-w-0 flex-col lg:flex">
            <span className="lg:text-body-sm sr-only lg:not-sr-only lg:font-semibold">
              Sam Rivera
            </span>
            <span className="text-label text-text-tertiary hidden truncate font-normal lg:block">
              sam@example.com
            </span>
          </span>
        </div>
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

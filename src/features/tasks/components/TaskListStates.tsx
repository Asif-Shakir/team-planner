import type { ReactNode } from 'react';
import { Plus, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ErrorPanel } from '@/components/ui/ErrorPanel';
import { TASK_LIMIT } from '@/domain/task-limit';
import type { UserFacingError } from '../user-facing-error';
import { TASK_GRID_WITH_ACTIONS } from './task-grid';
import { cn } from '@/components/ui/cn';

function StateMessage({
  illustration,
  title,
  description,
  children,
}: {
  illustration: ReactNode;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="animate-rise flex flex-col items-center gap-4 px-6 py-12 text-center md:py-18">
      {illustration}
      <div className="max-w-95">
        <h2 className="text-dialog-title text-text">{title}</h2>
        <p className="text-body text-text-secondary mt-1.5">{description}</p>
      </div>
      {children}
    </div>
  );
}

export function TaskListSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading tasks…</span>
      <div aria-hidden="true">
        {Array.from({ length: TASK_LIMIT }, (_, index) => (
          <div
            key={index}
            className={cn(
              'border-sunken grid min-h-18 grid-cols-[2.75rem_minmax(0,1fr)] items-center gap-x-3 border-t px-2 first:border-t-0 md:min-h-14 md:px-4',
              TASK_GRID_WITH_ACTIONS,
            )}
          >
            <span className="skeleton size-5 rounded-full md:justify-self-center" />
            <span className="skeleton h-3.5 w-3/5 rounded-xs md:w-4/5" />
            <span className="skeleton hidden h-5.5 w-16 rounded-sm md:block" />
            <span className="skeleton hidden h-3.5 w-14 rounded-xs md:block" />
            <span className="skeleton hidden h-5 w-14 justify-self-end rounded-xs md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyIllustration() {
  return (
    <svg
      aria-hidden="true"
      width="104"
      height="80"
      viewBox="0 0 104 80"
      fill="none"
      className="animate-float"
    >
      <rect x="8" y="6" width="76" height="62" rx="10" className="fill-surface stroke-border" />
      <circle cx="24" cy="24" r="5.5" strokeWidth="1.6" className="stroke-primary-border" />
      <rect x="36" y="21" width="34" height="6" rx="3" className="fill-primary-subtle" />
      <circle cx="24" cy="42" r="5.5" strokeWidth="1.6" className="stroke-border-strong" />
      <rect x="36" y="39" width="24" height="6" rx="3" className="fill-sunken" />
      <circle cx="74" cy="56" r="13" className="fill-primary" />
      <path d="M74 50.5v11M68.5 56h11" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyWorkspaceState({
  workspaceLabel,
  canCreate,
  onAdd,
}: {
  workspaceLabel: string;
  canCreate: boolean;
  onAdd: () => void;
}) {
  return canCreate ? (
    <StateMessage
      illustration={<EmptyIllustration />}
      title={
        workspaceLabel === 'Personal'
          ? 'No tasks yet'
          : `No ${workspaceLabel.toLowerCase()} tasks yet`
      }
      description={`Add your first task to start planning. Each workspace holds up to ${TASK_LIMIT} tasks on the free plan.`}
    >
      <Button variant="primary" icon={<Plus aria-hidden="true" />} onClick={onAdd}>
        Add your first task
      </Button>
    </StateMessage>
  ) : (
    <StateMessage
      illustration={<EmptyIllustration />}
      title={`No ${workspaceLabel.toLowerCase()} tasks yet`}
      description="When an owner or member adds a task, it will show up here. You have view-only access to this workspace."
    />
  );
}

export function EmptyFilterState({
  filterName,
  onShowAll,
}: {
  filterName: string;
  onShowAll: () => void;
}) {
  return (
    <StateMessage
      illustration={<EmptyIllustration />}
      title={`No ${filterName} tasks`}
      description="Nothing in this workspace has that status right now."
    >
      <Button onClick={onShowAll}>Show all tasks</Button>
    </StateMessage>
  );
}

export function LoadErrorState({
  error,
  onRetry,
}: {
  error: UserFacingError | null;
  onRetry: () => void;
}) {
  return (
    <ErrorPanel
      title={error?.title ?? 'We couldn’t load your tasks'}
      message={
        error?.message ??
        'The request didn’t go through. Your tasks are safe. Check your connection and try again.'
      }
    >
      <Button icon={<RotateCw aria-hidden="true" />} onClick={onRetry}>
        Retry
      </Button>
    </ErrorPanel>
  );
}

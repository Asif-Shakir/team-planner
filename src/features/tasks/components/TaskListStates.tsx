import type { ReactNode } from 'react';
import { CircleAlert, Plus, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TASK_LIMIT } from '@/domain/task-limit';
import type { UserFacingError } from '../user-facing-error';
import { TASK_GRID_WITH_ACTIONS } from './task-grid';
import { cn } from '@/components/ui/cn';

/** What takes the place of the list when there is nothing to list. */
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
    <div className="flex flex-col items-center gap-4 px-6 py-12 text-center md:py-18">
      {illustration}
      <div className="max-w-95">
        <h2 className="text-dialog-title text-text">{title}</h2>
        <p className="text-body text-text-secondary mt-1.5">{description}</p>
      </div>
      {children}
    </div>
  );
}

/** Five placeholder rows while the tasks load. Announced once, not row by row. */
export function TaskListSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading tasks…</span>
      <div aria-hidden="true">
        {Array.from({ length: TASK_LIMIT }, (_, index) => (
          <div
            key={index}
            className={cn(
              'border-sunken grid min-h-18 animate-pulse grid-cols-[2.75rem_minmax(0,1fr)] items-center gap-x-3 border-t px-2 first:border-t-0 md:min-h-14 md:px-4',
              TASK_GRID_WITH_ACTIONS,
            )}
          >
            <span className="bg-skeleton size-5 rounded-full md:justify-self-center" />
            <span className="bg-skeleton h-3.5 w-3/5 rounded-xs md:w-4/5" />
            <span className="bg-skeleton hidden h-5.5 w-16 rounded-sm md:block" />
            <span className="bg-skeleton hidden h-3.5 w-14 rounded-xs md:block" />
            <span className="bg-skeleton hidden h-5 w-14 justify-self-end rounded-xs md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyIllustration() {
  return (
    <svg aria-hidden="true" width="104" height="80" viewBox="0 0 104 80" fill="none">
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

/** A workspace with no tasks at all. Only people who can add tasks are offered the button. */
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

/** Tasks exist, but none match the chosen status filter. */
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

/** The tasks could not be loaded. Nothing is lost; Retry asks again. */
export function LoadErrorState({
  error,
  onRetry,
}: {
  error: UserFacingError | null;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 px-6 py-12 text-center md:py-18">
      <span className="bg-error-bg text-error grid size-12 place-items-center rounded-full">
        <CircleAlert aria-hidden="true" className="size-6" />
      </span>
      <div className="max-w-95">
        <h2 className="text-dialog-title text-text">
          {error?.title ?? 'We couldn’t load your tasks'}
        </h2>
        <p className="text-body text-text-secondary mt-1.5">
          {error?.message ??
            'The request didn’t go through. Your tasks are safe. Check your connection and try again.'}
        </p>
      </div>
      <Button icon={<RotateCw aria-hidden="true" />} onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}

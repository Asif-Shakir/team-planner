import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { cn } from '@/components/ui/cn';
import { TASK_STATUS_LABELS, type TaskStatus } from '@/domain/task';

/** Colour for each status. The icon shape differs too, so status is never colour alone. */
const iconColors: Record<TaskStatus, string> = {
  todo: 'text-text-tertiary',
  doing: 'text-warning',
  done: 'text-success',
};

const badgeTones: Record<TaskStatus, BadgeTone> = {
  todo: 'neutral',
  doing: 'warning',
  done: 'success',
};

/** An empty ring for To do, a half-filled ring for Doing, a ticked disc for Done. */
export function StatusIcon({ status, className }: { status: TaskStatus; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className={cn('size-4 shrink-0', iconColors[status], className)}
    >
      {status === 'done' ? (
        <>
          <circle cx="10" cy="10" r="8" fill="currentColor" />
          <path
            d="m6.6 10.2 2.3 2.3 4.5-4.7"
            fill="none"
            stroke="#fff"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" strokeWidth="1.6" />
          {status === 'doing' && <path d="M10 4.5A5.5 5.5 0 0 1 10 15.5Z" fill="currentColor" />}
        </>
      )}
    </svg>
  );
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <Badge tone={badgeTones[status]} icon={<StatusIcon status={status} className="size-3" />}>
      {TASK_STATUS_LABELS[status]}
    </Badge>
  );
}

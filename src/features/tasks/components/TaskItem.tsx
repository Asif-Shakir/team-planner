import { Ellipsis, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { IconButton } from '@/components/ui/IconButton';
import { Spinner } from '@/components/ui/Spinner';
import type { TaskPermissions } from '@/domain/permissions';
import type { Task } from '@/domain/task';
import type { PendingAction } from '../hooks/task-board-reducer';
import { DueDate } from './DueDate';
import { StatusBadge, StatusIcon } from './StatusIcon';
import { taskGridClasses } from './task-grid';

const PENDING_TEXT: Record<PendingAction, string> = {
  update: 'Saving…',
  toggle: 'Saving…',
  delete: 'Deleting…',
};

export interface TaskItemProps {
  task: Task;
  permissions: TaskPermissions;
  /** What is happening to this task right now, if anything. Its controls are locked meanwhile. */
  pending?: PendingAction;
  today: string;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  /** Phones: opens the action sheet. */
  onOpenActions: (task: Task) => void;
}

/**
 * One task. A single piece of markup that is a table-like row from tablets up and a card on
 * phones: the layout changes with CSS, so there is one set of buttons to keep correct.
 * Only the actions the role may perform are rendered.
 */
export function TaskItem({
  task,
  permissions,
  pending,
  today,
  onToggle,
  onEdit,
  onDelete,
  onOpenActions,
}: TaskItemProps) {
  const done = task.status === 'done';
  const hasActions = permissions.edit || permissions.delete;
  const busy = pending !== undefined;

  return (
    <li
      data-task-id={task.id}
      aria-busy={busy || undefined}
      className={cn(
        'border-sunken bg-surface grid min-h-18 items-center gap-x-3 border-t pt-2 pr-1 pb-3 pl-1 first:border-t-0 md:min-h-14 md:py-0 md:pr-3 md:pl-4',
        // Phones: toggle, text, then the More button when there is anything to open.
        hasActions
          ? 'grid-cols-[2.75rem_minmax(0,1fr)_2.75rem]'
          : 'grid-cols-[2.75rem_minmax(0,1fr)]',
        taskGridClasses(hasActions),
      )}
    >
      {permissions.complete ? (
        <IconButton
          label={`Mark “${task.title}” as ${done ? 'not done' : 'done'}`}
          icon={pending === 'toggle' ? <Spinner /> : <StatusIcon status={task.status} />}
          size="responsive"
          // Not `disabled`: a button that is disabled while focused drops keyboard users out of
          // the list. It stays focusable, announces itself as unavailable and ignores clicks.
          aria-disabled={busy || undefined}
          data-action="toggle"
          onClick={() => {
            if (!busy) onToggle(task);
          }}
          className="row-span-2 row-start-1 self-start md:row-span-1 md:-ml-2 md:self-center lg:-ml-1.5"
        />
      ) : (
        // A guest cannot change the task, so the status is a plain icon, not a button.
        <span className="row-span-2 row-start-1 grid size-11 place-items-center self-start md:row-span-1 md:-ml-2 md:size-10 md:self-center lg:-ml-1.5 lg:size-8">
          <StatusIcon status={task.status} className="size-5 lg:size-4" />
        </span>
      )}

      <span
        className={cn(
          'text-card-title-sm md:text-card-title col-start-2 row-start-1 line-clamp-2 break-words md:line-clamp-1',
          done ? 'text-text-tertiary decoration-border-strong line-through' : 'text-text',
        )}
      >
        {task.title}
      </span>

      {/* Phones: a second line under the title. From tablets up its children become columns. */}
      <div className="col-start-2 row-start-2 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 md:contents">
        <StatusBadge status={task.status} />
        <DueDate task={task} today={today} />
        {pending && (
          <span
            role="status"
            className="text-label text-text-secondary ml-auto font-normal whitespace-nowrap md:justify-self-end"
          >
            {PENDING_TEXT[pending]}
          </span>
        )}
      </div>

      {hasActions && !busy && (
        <div className="hidden justify-end gap-1 md:flex">
          {permissions.edit && (
            <IconButton
              label={`Edit “${task.title}”`}
              icon={<Pencil aria-hidden="true" />}
              data-action="edit"
              onClick={() => onEdit(task)}
            />
          )}
          {permissions.delete && (
            <IconButton
              label={`Delete “${task.title}”`}
              icon={<Trash2 aria-hidden="true" />}
              tone="danger"
              data-action="delete"
              onClick={() => onDelete(task)}
            />
          )}
        </div>
      )}

      {hasActions && (
        <IconButton
          label={`More actions for “${task.title}”`}
          icon={<Ellipsis aria-hidden="true" />}
          size="lg"
          tooltip={false}
          data-action="more"
          disabled={busy}
          onClick={() => onOpenActions(task)}
          className="col-start-3 row-span-2 row-start-1 self-start md:hidden"
        />
      )}
    </li>
  );
}

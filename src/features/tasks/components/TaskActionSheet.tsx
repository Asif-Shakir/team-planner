import type { ReactNode } from 'react';
import { Check, Lock, Pencil, Trash2, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { Dialog, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import type { TaskPermissions } from '@/domain/permissions';
import type { Task } from '@/domain/task';
import { DueDate } from './DueDate';
import { StatusBadge } from './StatusIcon';

function SheetAction({
  icon,
  children,
  danger,
  onClick,
}: {
  icon: ReactNode;
  children: ReactNode;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'hover:bg-bg active:bg-sunken flex h-13 w-full cursor-pointer items-center gap-3.5 border-0 bg-transparent px-5 text-left text-base leading-[22px] font-medium [&_svg]:size-5 [&_svg]:shrink-0',
        danger ? 'text-error [&_svg]:text-error' : 'text-text [&_svg]:text-text-tertiary',
      )}
    >
      {icon}
      {children}
    </button>
  );
}

/**
 * The menu behind a task's More button on phones, where the row has no room for separate
 * icon buttons. It lists only what the role may do. A member is told why Delete is missing.
 */
export function TaskActionSheet({
  task,
  permissions,
  today,
  onClose,
  onToggle,
  onEdit,
  onDelete,
}: {
  /** The task whose actions are shown; null keeps the sheet closed. */
  task: Task | null;
  permissions: TaskPermissions;
  today: string;
  onClose: () => void;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const done = task?.status === 'done';

  /** Closes the sheet first, then runs the choice, so two dialogs are never open together. */
  function choose(action: (task: Task) => void) {
    if (!task) return;
    onClose();
    action(task);
  }

  return (
    <Dialog open={task !== null} onClose={onClose} size="confirm" mobile="sheet">
      {task && (
        <>
          <div className="border-border border-b px-5 pt-1 pb-3">
            <DialogTitle className="text-card-title-sm font-semibold wrap-break-word">
              {task.title}
            </DialogTitle>
            <DialogDescription className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <StatusBadge status={task.status} />
              <DueDate task={task} today={today} />
            </DialogDescription>
          </div>

          <div className="overflow-y-auto py-1.5">
            {permissions.complete && (
              <SheetAction
                icon={done ? <Undo2 aria-hidden="true" /> : <Check aria-hidden="true" />}
                onClick={() => choose(onToggle)}
              >
                {done ? 'Mark as not done' : 'Mark as done'}
              </SheetAction>
            )}
            {permissions.edit && (
              <SheetAction icon={<Pencil aria-hidden="true" />} onClick={() => choose(onEdit)}>
                Edit task
              </SheetAction>
            )}
            {permissions.delete ? (
              <>
                <div className="bg-border mx-5 my-1 h-px" />
                <SheetAction
                  danger
                  icon={<Trash2 aria-hidden="true" />}
                  onClick={() => choose(onDelete)}
                >
                  Delete task
                </SheetAction>
              </>
            ) : (
              <p className="text-body-sm text-text-tertiary flex items-center gap-2 px-5 py-3">
                <Lock aria-hidden="true" className="size-4 shrink-0" />
                Only owners can delete tasks.
              </p>
            )}
          </div>

          <div className="px-4 pb-3">
            <Button variant="secondary" size="xl" className="w-full" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}

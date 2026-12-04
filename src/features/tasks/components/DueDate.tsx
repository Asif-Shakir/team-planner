import { Calendar, CircleAlert } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { isDueToday, isOverdue } from '@/domain/due-date';
import type { Task } from '@/domain/task';
import { formatDateKey } from '../format-due-date';

/**
 * The due date of a task. "Today" and "Overdue" are written out and given an icon, so they
 * do not depend on colour. A finished task is never shown as overdue.
 */
export function DueDate({
  task,
  today,
}: {
  task: Pick<Task, 'dueDate' | 'status'>;
  today: string;
}) {
  const overdue = isOverdue(task, today);
  const dueToday = !overdue && task.status !== 'done' && isDueToday(task, today);

  const text = overdue
    ? `${formatDateKey(task.dueDate, today)} · Overdue`
    : dueToday
      ? 'Today'
      : formatDateKey(task.dueDate, today);

  return (
    <span
      className={cn(
        'text-body-sm inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums [&_svg]:size-3.5 [&_svg]:shrink-0',
        overdue && 'text-error font-medium',
        dueToday && 'text-primary-text font-medium',
        !overdue && !dueToday && 'text-text-tertiary',
      )}
    >
      {overdue ? <CircleAlert aria-hidden="true" /> : <Calendar aria-hidden="true" />}
      <span className="sr-only">Due </span>
      {text}
    </span>
  );
}

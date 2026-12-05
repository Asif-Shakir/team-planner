import type { ReactNode, Ref } from 'react';
import { cn } from '@/components/ui/cn';
import type { TaskPermissions } from '@/domain/permissions';
import type { Task } from '@/domain/task';
import { TaskItem, type TaskItemProps } from './TaskItem';
import { taskGridClasses } from './task-grid';

export function TaskListCard({ children, ref }: { children: ReactNode; ref?: Ref<HTMLElement> }) {
  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-label="Tasks"
      className="border-border bg-surface overflow-hidden outline-none max-md:rounded-lg max-md:border max-md:shadow-xs"
    >
      {children}
    </section>
  );
}

export interface TaskListProps extends Omit<TaskItemProps, 'task' | 'pending'> {
  tasks: readonly Task[];
  permissions: TaskPermissions;
  pending: Readonly<Record<string, TaskItemProps['pending']>>;
}

export function TaskList({ tasks, pending, ...itemProps }: TaskListProps) {
  const hasActions = itemProps.permissions.edit || itemProps.permissions.delete;

  return (
    <>
      <div
        aria-hidden="true"
        className={cn(
          'border-border bg-surface-subtle text-label text-text-tertiary hidden h-9 items-center gap-x-3 border-b pr-3 pl-4 md:grid',
          taskGridClasses(hasActions),
        )}
      >
        <span />
        <span>Task</span>
        <span>Status</span>
        <span>Due date</span>
        {hasActions && <span className="pr-1.5 text-right">Actions</span>}
      </div>
      <ul role="list" className="task-rows">
        {tasks.map((task) => (
          <TaskItem key={task.id} task={task} pending={pending[task.id]} {...itemProps} />
        ))}
      </ul>
    </>
  );
}

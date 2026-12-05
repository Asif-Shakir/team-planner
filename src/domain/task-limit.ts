import { TaskLimitError } from './errors';

export const TASK_LIMIT = 5;

export function isAtLimit(taskCount: number): boolean {
  return taskCount >= TASK_LIMIT;
}

export function assertCanAddTask(currentTaskCount: number): void {
  if (isAtLimit(currentTaskCount)) {
    throw new TaskLimitError(TASK_LIMIT);
  }
}

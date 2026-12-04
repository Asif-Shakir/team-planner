import { TaskLimitError } from './errors';

/** The free plan allows this many tasks in each workspace, counted separately. */
export const TASK_LIMIT = 5;

export function isAtLimit(taskCount: number): boolean {
  return taskCount >= TASK_LIMIT;
}

/** Throws when the workspace is already full. Call it before creating a task. */
export function assertCanAddTask(currentTaskCount: number): void {
  if (isAtLimit(currentTaskCount)) {
    throw new TaskLimitError(TASK_LIMIT);
  }
}

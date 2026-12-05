import { TASK_STATUSES, type TaskStatus } from './task';

export const TASK_FILTERS = ['all', ...TASK_STATUSES] as const;

export type TaskFilter = 'all' | TaskStatus;

export const DEFAULT_TASK_FILTER: TaskFilter = 'all';

export function isTaskFilter(value: unknown): value is TaskFilter {
  return (TASK_FILTERS as readonly unknown[]).includes(value);
}

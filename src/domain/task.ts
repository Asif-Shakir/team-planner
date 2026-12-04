import type { WorkspaceId } from './workspace';

export const TASK_STATUSES = ['todo', 'doing', 'done'] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To do',
  doing: 'Doing',
  done: 'Done',
};

/** What a person types into the task form. */
export interface TaskInput {
  title: string;
  /** Calendar date as `YYYY-MM-DD`, with no time or timezone. */
  dueDate: string;
  status: TaskStatus;
}

export interface Task extends TaskInput {
  id: string;
  workspaceId: WorkspaceId;
  /** ISO 8601 timestamps in UTC. */
  createdAt: string;
  updatedAt: string;
}

interface CreateTaskParams {
  input: TaskInput;
  workspaceId: WorkspaceId;
  id: string;
  now: Date;
}

/**
 * Builds a new task. The id and the clock are passed in rather than generated here,
 * so this stays a pure function and tests never depend on the real time.
 */
export function createTask({ input, workspaceId, id, now }: CreateTaskParams): Task {
  const timestamp = now.toISOString();
  return { ...input, id, workspaceId, createdAt: timestamp, updatedAt: timestamp };
}

/** Applies edited fields. The id, workspace and creation time never change. */
export function updateTask(task: Task, input: TaskInput, now: Date): Task {
  return { ...task, ...input, updatedAt: now.toISOString() };
}

/** The one-click "complete" action: Done becomes To do, anything else becomes Done. */
export function toggleDone(task: Task, now: Date): Task {
  const status: TaskStatus = task.status === 'done' ? 'todo' : 'done';
  return updateTask(task, { title: task.title, dueDate: task.dueDate, status }, now);
}

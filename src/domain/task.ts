import type { WorkspaceId } from './workspace';

export const TASK_STATUSES = ['todo', 'doing', 'done'] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To do',
  doing: 'Doing',
  done: 'Done',
};

export interface TaskInput {
  title: string;
  dueDate: string;
  status: TaskStatus;
}

export interface Task extends TaskInput {
  id: string;
  workspaceId: WorkspaceId;
  createdAt: string;
  updatedAt: string;
}

interface CreateTaskParams {
  input: TaskInput;
  workspaceId: WorkspaceId;
  id: string;
  now: Date;
}

export function createTask({ input, workspaceId, id, now }: CreateTaskParams): Task {
  const timestamp = now.toISOString();
  return { ...input, id, workspaceId, createdAt: timestamp, updatedAt: timestamp };
}

export function updateTask(task: Task, input: TaskInput, now: Date): Task {
  return { ...task, ...input, updatedAt: now.toISOString() };
}

export function toggleDone(task: Task, now: Date): Task {
  const status: TaskStatus = task.status === 'done' ? 'todo' : 'done';
  return updateTask(task, { title: task.title, dueDate: task.dueDate, status }, now);
}

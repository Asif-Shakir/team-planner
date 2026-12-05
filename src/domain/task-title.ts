import { ValidationError } from './errors';
import type { Task } from './task';
import { WORKSPACE_LABELS, type WorkspaceId } from './workspace';

export function normalizeTitle(title: string): string {
  return title.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

export function duplicateTitleMessage(workspaceId: WorkspaceId): string {
  return `${WORKSPACE_LABELS[workspaceId]} already has a task with this title. Use a different title.`;
}

export function isTitleTaken(
  tasks: readonly Pick<Task, 'id' | 'title'>[],
  title: string,
  ignoreTaskId?: string,
): boolean {
  const wanted = normalizeTitle(title);
  return tasks.some((task) => task.id !== ignoreTaskId && normalizeTitle(task.title) === wanted);
}

export function assertTitleAvailable(
  workspaceId: WorkspaceId,
  tasks: readonly Pick<Task, 'id' | 'title'>[],
  title: string,
  ignoreTaskId?: string,
): void {
  if (isTitleTaken(tasks, title, ignoreTaskId)) {
    throw new ValidationError({ title: duplicateTitleMessage(workspaceId) });
  }
}

import { ValidationError } from './errors';
import type { Task } from './task';
import { WORKSPACE_LABELS, type WorkspaceId } from './workspace';

/**
 * Two titles are the same task name when they only differ in capital letters or in extra
 * spaces: "Buy milk", "buy milk" and "  Buy   milk " all count as one title.
 */
export function normalizeTitle(title: string): string {
  return title.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

/** The sentence shown under the title field. */
export function duplicateTitleMessage(workspaceId: WorkspaceId): string {
  return `${WORKSPACE_LABELS[workspaceId]} already has a task with this title. Use a different title.`;
}

/**
 * Is `title` already used by another task in `tasks`? Titles only have to be unique inside one
 * workspace, so pass that workspace's tasks. The task being edited is ignored, which lets a
 * person save a task under its own title.
 */
export function isTitleTaken(
  tasks: readonly Pick<Task, 'id' | 'title'>[],
  title: string,
  ignoreTaskId?: string,
): boolean {
  const wanted = normalizeTitle(title);
  return tasks.some((task) => task.id !== ignoreTaskId && normalizeTitle(task.title) === wanted);
}

/**
 * Throws a ValidationError on the title field when another task already has this title.
 * Used where tasks are saved, so the rule also holds when two browser tabs race.
 */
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

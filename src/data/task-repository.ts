import type { Task } from '@/domain/task';
import type { WorkspaceId } from '@/domain/workspace';

/**
 * Where tasks are kept. This is the only thing the rest of the app knows about data.
 *
 * Today it is implemented by a fake API in front of localStorage. A real backend would be
 * one more class that implements this interface; nothing above it would change.
 *
 * Every method takes or carries a workspace id, so one workspace's tasks can never be
 * read or changed through another's.
 *
 * Repositories only store. Rules such as permissions, validation and the task limit are
 * checked by the task service before a repository is called.
 */
export interface TaskRepository {
  list(workspaceId: WorkspaceId): Promise<Task[]>;
  create(task: Task): Promise<Task>;
  /** Replaces the stored task with the same id. Throws TaskNotFoundError if it is gone. */
  update(task: Task): Promise<Task>;
  /** Throws TaskNotFoundError if the task is already gone. */
  remove(workspaceId: WorkspaceId, taskId: string): Promise<void>;
}

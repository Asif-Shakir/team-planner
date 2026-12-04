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
 * Permissions and validation are checked by the task service before a repository is called.
 * The task limit and unique titles are checked by the repository itself, because only the
 * place that stores the tasks can look at them and save in one indivisible step. A real
 * backend would do the same.
 */
export interface TaskRepository {
  list(workspaceId: WorkspaceId): Promise<Task[]>;
  /**
   * Throws TaskLimitError if the workspace already holds the maximum number of tasks, and a
   * ValidationError on `title` if another task in the workspace has the same title.
   */
  create(task: Task): Promise<Task>;
  /**
   * Replaces the stored task with the same id. Throws TaskNotFoundError if it is gone, and a
   * ValidationError on `title` if the title changed to one another task already has.
   */
  update(task: Task): Promise<Task>;
  /** Throws TaskNotFoundError if the task is already gone. */
  remove(workspaceId: WorkspaceId, taskId: string): Promise<void>;
}

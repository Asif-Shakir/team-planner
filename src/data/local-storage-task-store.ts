import { StorageError, TaskNotFoundError } from '@/domain/errors';
import type { Task } from '@/domain/task';
import { assertCanAddTask } from '@/domain/task-limit';
import { taskSchema } from '@/domain/task-schema';
import { assertTitleAvailable, normalizeTitle } from '@/domain/task-title';
import type { WorkspaceId } from '@/domain/workspace';
import type { KeyValueStorage } from './key-value-storage';
import type { TaskRepository } from './task-repository';

/**
 * One key per workspace keeps Personal and Team physically separate. The version in the
 * key lets a future change to the stored shape start from a clean key instead of
 * misreading old data.
 */
const KEY_PREFIX = 'team-planner:v1:tasks:';

export function storageKeyFor(workspaceId: WorkspaceId): string {
  return `${KEY_PREFIX}${workspaceId}`;
}

/** Called when stored data had to be discarded, so the app can log it. */
export type CorruptDataReporter = (workspaceId: WorkspaceId, detail: string) => void;

/**
 * Stores tasks in browser storage.
 *
 * Whatever is stored is untrusted: another tab, an older version of the app or the user
 * can all change it. Every record is checked against the task schema when read. Records
 * that fail are dropped and reported rather than crashing the app, and the next write
 * saves the cleaned list.
 *
 * Each operation reads and writes in one synchronous step, so two operations can never
 * interleave and overwrite each other's change.
 */
export class LocalStorageTaskStore implements TaskRepository {
  constructor(
    private readonly storage: KeyValueStorage,
    private readonly reportCorruptData: CorruptDataReporter = () => {},
  ) {}

  async list(workspaceId: WorkspaceId): Promise<Task[]> {
    return this.read(workspaceId);
  }

  async create(task: Task): Promise<Task> {
    const tasks = this.read(task.workspaceId);
    // The limit is checked here, in the same synchronous step as the write. Nothing can run
    // between the count and the save, so two creates at four tasks can never both succeed.
    assertCanAddTask(tasks.length);
    assertTitleAvailable(task.workspaceId, tasks, task.title);
    this.write(task.workspaceId, [...tasks, task]);
    return task;
  }

  async update(task: Task): Promise<Task> {
    const tasks = this.read(task.workspaceId);
    const current = tasks.find((existing) => existing.id === task.id);
    if (!current) {
      throw new TaskNotFoundError(task.id);
    }
    // Only a changed title is checked. Tasks saved before this rule existed may share a title,
    // and they must still be completable and editable without being forced to rename.
    if (normalizeTitle(task.title) !== normalizeTitle(current.title)) {
      assertTitleAvailable(task.workspaceId, tasks, task.title, task.id);
    }
    this.write(
      task.workspaceId,
      tasks.map((existing) => (existing.id === task.id ? task : existing)),
    );
    return task;
  }

  async remove(workspaceId: WorkspaceId, taskId: string): Promise<void> {
    const tasks = this.read(workspaceId);
    if (!tasks.some((existing) => existing.id === taskId)) {
      throw new TaskNotFoundError(taskId);
    }
    this.write(
      workspaceId,
      tasks.filter((existing) => existing.id !== taskId),
    );
  }

  private read(workspaceId: WorkspaceId): Task[] {
    let raw: string | null;
    try {
      raw = this.storage.getItem(storageKeyFor(workspaceId));
    } catch (cause) {
      throw toStorageError('Could not read saved tasks', cause);
    }
    if (raw === null) return [];

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      this.reportCorruptData(workspaceId, 'Saved tasks are not valid JSON');
      return [];
    }
    if (!Array.isArray(parsed)) {
      this.reportCorruptData(workspaceId, 'Saved tasks are not a list');
      return [];
    }

    const tasks: Task[] = [];
    for (const record of parsed) {
      const result = taskSchema.safeParse(record);
      // A record filed under the wrong workspace is treated as corrupt too, so
      // isolation holds even if the stored data was edited by hand.
      if (result.success && result.data.workspaceId === workspaceId) {
        tasks.push(result.data);
      }
    }
    const discarded = parsed.length - tasks.length;
    if (discarded > 0) {
      this.reportCorruptData(workspaceId, `Discarded ${discarded} invalid saved task(s)`);
    }
    return tasks;
  }

  private write(workspaceId: WorkspaceId, tasks: Task[]): void {
    try {
      this.storage.setItem(storageKeyFor(workspaceId), JSON.stringify(tasks));
    } catch (cause) {
      throw toStorageError('Could not save tasks', cause);
    }
  }
}

function toStorageError(message: string, cause: unknown): StorageError {
  return cause instanceof StorageError ? cause : new StorageError(message, { cause });
}

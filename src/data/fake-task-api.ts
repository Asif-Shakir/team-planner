import { RepositoryError } from '@/domain/errors';
import type { Task } from '@/domain/task';
import type { WorkspaceId } from '@/domain/workspace';
import type { TaskRepository } from './task-repository';

/** Every request takes about this long, as a real network call would. */
export const FAKE_API_DELAY_MS = 1000;

/** One request in five fails, so loading, error and retry states get exercised. */
export const FAKE_API_FAILURE_RATE = 0.2;

export interface FakeTaskApiOptions {
  delayMs?: number;
  failureRate?: number;
  /** Returns a number from 0 up to (not including) 1. Replaceable so tests are deterministic. */
  random?: () => number;
  /** Replaceable so tests do not have to wait a real second per request. */
  wait?: (ms: number) => Promise<void>;
}

/**
 * Makes any repository behave like a slow, unreliable network service.
 *
 * Every call (reads and writes) waits, then fails or succeeds. The failure is decided
 * before the real repository is touched, so a failed write changes nothing and retrying
 * it can never create a duplicate or lose an earlier change.
 *
 * The rest of the app only sees the TaskRepository interface, so it cannot tell this
 * apart from a real backend.
 */
export class FakeTaskApi implements TaskRepository {
  private readonly delayMs: number;
  private readonly failureRate: number;
  private readonly random: () => number;
  private readonly wait: (ms: number) => Promise<void>;

  constructor(
    private readonly inner: TaskRepository,
    options: FakeTaskApiOptions = {},
  ) {
    this.delayMs = options.delayMs ?? FAKE_API_DELAY_MS;
    this.failureRate = options.failureRate ?? FAKE_API_FAILURE_RATE;
    this.random = options.random ?? Math.random;
    this.wait = options.wait ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  }

  list(workspaceId: WorkspaceId): Promise<Task[]> {
    return this.request(() => this.inner.list(workspaceId));
  }

  create(task: Task): Promise<Task> {
    return this.request(() => this.inner.create(task));
  }

  update(task: Task): Promise<Task> {
    return this.request(() => this.inner.update(task));
  }

  remove(workspaceId: WorkspaceId, taskId: string): Promise<void> {
    return this.request(() => this.inner.remove(workspaceId, taskId));
  }

  private async request<T>(operation: () => Promise<T>): Promise<T> {
    await this.wait(this.delayMs);
    if (this.random() < this.failureRate) {
      throw new RepositoryError('Simulated request failure');
    }
    return operation();
  }
}

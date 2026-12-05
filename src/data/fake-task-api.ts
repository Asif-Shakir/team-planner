import { RepositoryError } from '@/domain/errors';
import type { Task } from '@/domain/task';
import type { WorkspaceId } from '@/domain/workspace';
import type { TaskRepository } from './task-repository';

export const FAKE_API_DELAY_MS = 1000;

export const FAKE_API_FAILURE_RATE = 0.2;

export interface FakeTaskApiOptions {
  delayMs?: number;
  failureRate?: number;
  random?: () => number;
  wait?: (ms: number) => Promise<void>;
}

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

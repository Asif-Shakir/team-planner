import { FakeTaskApi } from './fake-task-api';
import { createBrowserStorage } from './key-value-storage';
import { LocalStorageTaskStore } from './local-storage-task-store';
import type { TaskRepository } from './task-repository';

/**
 * The one place that decides where tasks really live.
 *
 * Today: a fake API (slow, sometimes failing) in front of localStorage.
 * To use a real backend, return an object here that implements TaskRepository
 * and delete the two lines below. No other file needs to change.
 */
export function createTaskRepository(): TaskRepository {
  const store = new LocalStorageTaskStore(createBrowserStorage(), (workspaceId, detail) => {
    console.warn(`[storage] ${workspaceId}: ${detail}`);
  });
  return new FakeTaskApi(store);
}

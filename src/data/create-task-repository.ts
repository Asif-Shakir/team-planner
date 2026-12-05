import { FakeTaskApi } from './fake-task-api';
import { createBrowserStorage } from './key-value-storage';
import { LocalStorageTaskStore } from './local-storage-task-store';
import type { TaskRepository } from './task-repository';

export function createTaskRepository(): TaskRepository {
  const store = new LocalStorageTaskStore(createBrowserStorage(), (workspaceId, detail) => {
    console.warn(`[storage] ${workspaceId}: ${detail}`);
  });
  return new FakeTaskApi(store);
}

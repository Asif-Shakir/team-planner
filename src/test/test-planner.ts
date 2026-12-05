import { FakeTaskApi } from '@/data/fake-task-api';
import type { KeyValueStorage } from '@/data/key-value-storage';
import { LocalStorageTaskStore } from '@/data/local-storage-task-store';
import { createFilterStores } from '@/data/filter-store';
import { createRoleStore } from '@/data/role-store';
import { TaskService } from '@/features/tasks/task-service';

export const browserStorage: KeyValueStorage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

interface TestPlannerOptions {
  wait?: (ms: number) => Promise<void>;
}

export function createTestPlanner(options: TestPlannerOptions = {}) {
  const outcomes: number[] = [];
  const store = new LocalStorageTaskStore(browserStorage);
  const api = new FakeTaskApi(store, {
    wait: options.wait ?? (() => Promise.resolve()),
    random: () => outcomes.shift() ?? 0.99,
  });

  let idCounter = 0;
  const service = new TaskService(api, {
    now: () => new Date('2026-12-04T10:00:00.000Z'),
    newId: () => `task-${++idCounter}`,
  });

  return {
    service,
    store,
    roleStore: createRoleStore(browserStorage),
    filterStores: createFilterStores(browserStorage),
    failNext(count = 1) {
      outcomes.push(...Array<number>(count).fill(0));
    },
  };
}

export const validInput = { title: 'Write report', dueDate: '2026-12-10', status: 'todo' };

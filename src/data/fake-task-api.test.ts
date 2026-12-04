import { RepositoryError } from '@/domain/errors';
import { buildTask } from '@/test/fixtures';
import {
  FAKE_API_DELAY_MS,
  FAKE_API_FAILURE_RATE,
  FakeTaskApi,
  type FakeTaskApiOptions,
} from './fake-task-api';
import { LocalStorageTaskStore } from './local-storage-task-store';
import type { TaskRepository } from './task-repository';

const noWait = () => Promise.resolve();

function createApi(options: FakeTaskApiOptions = {}) {
  const store = new LocalStorageTaskStore({
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
  });
  return { store, api: new FakeTaskApi(store, { wait: noWait, ...options }) };
}

const task = buildTask({ id: 'p-1', workspaceId: 'personal' });

describe('FakeTaskApi', () => {
  describe('when a request succeeds', () => {
    it('passes create, read, update and delete through to the real repository', async () => {
      const { api } = createApi({ random: () => 0.99 });

      await api.create(task);
      expect(await api.list('personal')).toEqual([task]);

      await api.update({ ...task, status: 'done' });
      expect((await api.list('personal'))[0].status).toBe('done');

      await api.remove('personal', 'p-1');
      expect(await api.list('personal')).toEqual([]);
    });
  });

  describe('when a request fails', () => {
    const alwaysFail = () => 0;

    it('rejects with a RepositoryError', async () => {
      const { api } = createApi({ random: alwaysFail });
      await expect(api.list('personal')).rejects.toThrow(RepositoryError);
    });

    it('fails reads as well as writes', async () => {
      const { api } = createApi({ random: alwaysFail });
      await expect(api.list('team')).rejects.toThrow(RepositoryError);
      await expect(api.create(task)).rejects.toThrow(RepositoryError);
      await expect(api.update(task)).rejects.toThrow(RepositoryError);
      await expect(api.remove('personal', 'p-1')).rejects.toThrow(RepositoryError);
    });

    it('saves nothing when a create fails', async () => {
      const { api, store } = createApi({ random: alwaysFail });
      await expect(api.create(task)).rejects.toThrow();
      expect(await store.list('personal')).toEqual([]);
    });

    it('changes nothing when an update or delete fails', async () => {
      const { store } = createApi();
      await store.create(task);
      const failing = new FakeTaskApi(store, { wait: noWait, random: alwaysFail });

      await expect(failing.update({ ...task, title: 'Changed' })).rejects.toThrow();
      await expect(failing.remove('personal', 'p-1')).rejects.toThrow();

      expect(await store.list('personal')).toEqual([task]);
    });

    it('can be retried: the retry succeeds and the task exists exactly once', async () => {
      const outcomes = [0, 0.99]; // first request fails, the retry succeeds
      const { api, store } = createApi({ random: () => outcomes.shift() ?? 0.99 });

      await expect(api.create(task)).rejects.toThrow(RepositoryError);
      await api.create(task);

      expect(await store.list('personal')).toEqual([task]);
    });

    it('does not lose earlier successful changes when a later request fails', async () => {
      const outcomes = [0.99, 0]; // create succeeds, the next create fails
      const { api, store } = createApi({ random: () => outcomes.shift() ?? 0.99 });
      const second = buildTask({ id: 'p-2', workspaceId: 'personal' });

      await api.create(task);
      await expect(api.create(second)).rejects.toThrow();

      expect(await store.list('personal')).toEqual([task]);
    });
  });

  describe('timing and failure rate', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    function stubRepository(): TaskRepository {
      return {
        list: vi.fn().mockResolvedValue([]),
        create: vi.fn(),
        update: vi.fn(),
        remove: vi.fn(),
      };
    }

    it('takes one second per request by default', async () => {
      vi.useFakeTimers();
      const api = new FakeTaskApi(stubRepository(), { random: () => 0.99 });
      let settled = false;
      const request = api.list('personal').then(() => (settled = true));

      await vi.advanceTimersByTimeAsync(FAKE_API_DELAY_MS - 1);
      expect(settled).toBe(false);

      await vi.advanceTimersByTimeAsync(1);
      await request;
      expect(settled).toBe(true);
      expect(FAKE_API_DELAY_MS).toBe(1000);
    });

    it('fails one request in five by default', async () => {
      expect(FAKE_API_FAILURE_RATE).toBe(0.2);

      const failsBelow = new FakeTaskApi(stubRepository(), { wait: noWait, random: () => 0.19 });
      await expect(failsBelow.list('personal')).rejects.toThrow(RepositoryError);

      const succeedsAt = new FakeTaskApi(stubRepository(), { wait: noWait, random: () => 0.2 });
      await expect(succeedsAt.list('personal')).resolves.toEqual([]);
    });

    it('does not touch the real repository when the request fails', async () => {
      const repository = stubRepository();
      const api = new FakeTaskApi(repository, { wait: noWait, random: () => 0 });

      await expect(api.create(task)).rejects.toThrow();

      expect(repository.create).not.toHaveBeenCalled();
    });
  });
});

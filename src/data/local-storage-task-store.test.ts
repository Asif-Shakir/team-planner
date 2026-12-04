import { StorageError, TaskLimitError, TaskNotFoundError, ValidationError } from '@/domain/errors';
import { buildTask } from '@/test/fixtures';
import type { KeyValueStorage } from './key-value-storage';
import { LocalStorageTaskStore, storageKeyFor } from './local-storage-task-store';

/** Real browser storage (provided by jsdom), cleared between tests by the setup file. */
const browserStorage: KeyValueStorage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

const personalTask = buildTask({ id: 'p-1', title: 'Buy milk', workspaceId: 'personal' });
const teamTask = buildTask({ id: 't-1', title: 'Plan sprint', workspaceId: 'team' });

describe('LocalStorageTaskStore', () => {
  describe('saving and reading', () => {
    it('starts empty', async () => {
      expect(await new LocalStorageTaskStore(browserStorage).list('personal')).toEqual([]);
    });

    it('returns a created task', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      await store.create(personalTask);
      expect(await store.list('personal')).toEqual([personalTask]);
    });

    it('keeps tasks in the order they were created', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      const second = buildTask({ id: 'p-2', workspaceId: 'personal' });
      await store.create(personalTask);
      await store.create(second);
      expect((await store.list('personal')).map((task) => task.id)).toEqual(['p-1', 'p-2']);
    });

    it('survives a page refresh: a brand new store sees what an earlier one saved', async () => {
      await new LocalStorageTaskStore(browserStorage).create(personalTask);

      const afterRefresh = new LocalStorageTaskStore(browserStorage);
      expect(await afterRefresh.list('personal')).toEqual([personalTask]);
    });

    it('updates a task in place without touching the others', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      const other = buildTask({ id: 'p-2', title: 'Other', workspaceId: 'personal' });
      await store.create(personalTask);
      await store.create(other);

      await store.update({ ...personalTask, title: 'Buy oat milk', status: 'done' });

      expect(await store.list('personal')).toEqual([
        { ...personalTask, title: 'Buy oat milk', status: 'done' },
        other,
      ]);
    });

    it('removes only the chosen task', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      const other = buildTask({ id: 'p-2', workspaceId: 'personal' });
      await store.create(personalTask);
      await store.create(other);

      await store.remove('personal', 'p-1');

      expect(await store.list('personal')).toEqual([other]);
    });

    it('refuses to update or remove a task that no longer exists', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      await expect(store.update(personalTask)).rejects.toThrow(TaskNotFoundError);
      await expect(store.remove('personal', 'missing')).rejects.toThrow(TaskNotFoundError);
    });
  });

  describe('task limit', () => {
    const fillWorkspace = async (store: LocalStorageTaskStore, count: number) => {
      for (let i = 1; i <= count; i++) {
        await store.create(
          buildTask({ id: `p-${i}`, title: `Task ${i}`, workspaceId: 'personal' }),
        );
      }
    };

    it('stores five tasks and refuses the sixth', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      await fillWorkspace(store, 5);

      await expect(
        store.create(buildTask({ id: 'p-6', title: 'Task 6', workspaceId: 'personal' })),
      ).rejects.toThrow(TaskLimitError);
      expect(await store.list('personal')).toHaveLength(5);
    });

    it('lets only one of two simultaneous creates through when one slot is left', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      await fillWorkspace(store, 4);

      const results = await Promise.allSettled([
        store.create(buildTask({ id: 'race-a', title: 'Race A', workspaceId: 'personal' })),
        store.create(buildTask({ id: 'race-b', title: 'Race B', workspaceId: 'personal' })),
      ]);

      expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
      expect(await store.list('personal')).toHaveLength(5);
    });

    it('counts each workspace separately', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      await fillWorkspace(store, 5);

      await expect(
        store.create(buildTask({ id: 't-1', workspaceId: 'team' })),
      ).resolves.toBeTruthy();
    });

    it('frees a slot when a task is deleted', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      await fillWorkspace(store, 5);

      await store.remove('personal', 'p-1');

      await expect(
        store.create(buildTask({ id: 'p-6', workspaceId: 'personal' })),
      ).resolves.toBeTruthy();
    });
  });

  describe('unique titles', () => {
    const duplicateMessage = 'Personal already has a task with this title. Use a different title.';

    it('refuses a new task whose title is already used, and saves nothing', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      await store.create(personalTask);

      const twin = buildTask({ id: 'p-2', title: '  buy   MILK ', workspaceId: 'personal' });
      const error = await store.create(twin).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).fieldErrors).toEqual({ title: duplicateMessage });
      expect(await store.list('personal')).toEqual([personalTask]);
    });

    it('lets two simultaneous creates with the same title through only once', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      const results = await Promise.allSettled([
        store.create(buildTask({ id: 'p-1', title: 'Same', workspaceId: 'personal' })),
        store.create(buildTask({ id: 'p-2', title: 'Same', workspaceId: 'personal' })),
      ]);

      expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
      expect(await store.list('personal')).toHaveLength(1);
    });

    it('allows the same title in the other workspace', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      await store.create(personalTask);

      await store.create(buildTask({ id: 't-9', title: 'Buy milk', workspaceId: 'team' }));

      expect(await store.list('team')).toHaveLength(1);
    });

    it('refuses an update that renames a task to another one’s title', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      const other = buildTask({ id: 'p-2', title: 'Other', workspaceId: 'personal' });
      await store.create(personalTask);
      await store.create(other);

      await expect(store.update({ ...other, title: 'buy milk' })).rejects.toBeInstanceOf(
        ValidationError,
      );
      expect((await store.list('personal'))[1]).toEqual(other);
    });

    it('lets a task keep its own title when its other details change', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      await store.create(personalTask);

      await store.update({ ...personalTask, title: 'BUY MILK', status: 'done' });

      expect((await store.list('personal'))[0]).toMatchObject({
        title: 'BUY MILK',
        status: 'done',
      });
    });

    it('keeps old tasks that already share a title completable and editable', async () => {
      // Saved before this rule existed.
      const first = buildTask({ id: 'p-1', title: 'test 2', workspaceId: 'personal' });
      const second = buildTask({ id: 'p-2', title: 'test 2', workspaceId: 'personal' });
      window.localStorage.setItem(storageKeyFor('personal'), JSON.stringify([first, second]));
      const store = new LocalStorageTaskStore(browserStorage);

      await store.update({ ...second, status: 'done' });
      await store.update({ ...first, dueDate: '2026-12-31' });

      expect(await store.list('personal')).toEqual([
        { ...first, dueDate: '2026-12-31' },
        { ...second, status: 'done' },
      ]);
    });

    it('reports a full workspace before a repeated title', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      for (let index = 0; index < 5; index++) {
        await store.create(
          buildTask({ id: 'p-' + index, title: 'T' + index, workspaceId: 'personal' }),
        );
      }

      await expect(
        store.create(buildTask({ id: 'p-9', title: 'T0', workspaceId: 'personal' })),
      ).rejects.toBeInstanceOf(TaskLimitError);
    });

    it('frees a title when its task is deleted', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      await store.create(personalTask);
      await store.remove('personal', personalTask.id);

      await store.create(buildTask({ id: 'p-2', title: 'Buy milk', workspaceId: 'personal' }));

      expect(await store.list('personal')).toHaveLength(1);
    });
  });

  describe('workspace isolation', () => {
    it('never shows one workspace the tasks of the other', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      await store.create(personalTask);
      await store.create(teamTask);

      expect(await store.list('personal')).toEqual([personalTask]);
      expect(await store.list('team')).toEqual([teamTask]);
    });

    it('keeps each workspace under its own storage key', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      await store.create(personalTask);

      expect(window.localStorage.getItem(storageKeyFor('personal'))).not.toBeNull();
      expect(window.localStorage.getItem(storageKeyFor('team'))).toBeNull();
      expect(storageKeyFor('personal')).not.toBe(storageKeyFor('team'));
    });

    it('does not let deleting in one workspace affect a task with the same id in the other', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      await store.create(buildTask({ id: 'same', workspaceId: 'personal' }));
      await store.create(buildTask({ id: 'same', workspaceId: 'team' }));

      await store.remove('team', 'same');

      expect(await store.list('personal')).toHaveLength(1);
      expect(await store.list('team')).toHaveLength(0);
    });

    it('ignores a task filed under the wrong workspace key', async () => {
      window.localStorage.setItem(storageKeyFor('personal'), JSON.stringify([teamTask]));
      const report = vi.fn();

      expect(await new LocalStorageTaskStore(browserStorage, report).list('personal')).toEqual([]);
      expect(report).toHaveBeenCalledOnce();
    });
  });

  describe('damaged saved data', () => {
    it('treats text that is not JSON as empty and reports it', async () => {
      window.localStorage.setItem(storageKeyFor('personal'), '{not json');
      const report = vi.fn();

      expect(await new LocalStorageTaskStore(browserStorage, report).list('personal')).toEqual([]);
      expect(report).toHaveBeenCalledWith('personal', expect.stringContaining('not valid JSON'));
    });

    it('treats JSON that is not a list as empty and reports it', async () => {
      window.localStorage.setItem(storageKeyFor('personal'), JSON.stringify({ tasks: [] }));
      const report = vi.fn();

      expect(await new LocalStorageTaskStore(browserStorage, report).list('personal')).toEqual([]);
      expect(report).toHaveBeenCalledWith('personal', expect.stringContaining('not a list'));
    });

    it('keeps the valid tasks and drops only the broken ones', async () => {
      window.localStorage.setItem(
        storageKeyFor('personal'),
        JSON.stringify([personalTask, { id: 'broken', title: 42 }, 'nonsense']),
      );
      const report = vi.fn();

      const tasks = await new LocalStorageTaskStore(browserStorage, report).list('personal');

      expect(tasks).toEqual([personalTask]);
      expect(report).toHaveBeenCalledWith('personal', expect.stringContaining('2 invalid'));
    });

    it('saves the cleaned list on the next write, so the damage does not come back', async () => {
      window.localStorage.setItem(
        storageKeyFor('personal'),
        JSON.stringify([personalTask, { id: 'broken' }]),
      );
      const store = new LocalStorageTaskStore(browserStorage);

      await store.create(buildTask({ id: 'p-2', workspaceId: 'personal' }));

      const saved = JSON.parse(window.localStorage.getItem(storageKeyFor('personal')) ?? '[]');
      expect(saved.map((task: { id: string }) => task.id)).toEqual(['p-1', 'p-2']);
    });
  });

  describe('storage that cannot be used', () => {
    const blocked: KeyValueStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };

    it('reports a StorageError when saved tasks cannot be read', async () => {
      await expect(new LocalStorageTaskStore(blocked).list('personal')).rejects.toThrow(
        StorageError,
      );
    });

    it('reports a StorageError when storage is full, and keeps what was already saved', async () => {
      const store = new LocalStorageTaskStore(browserStorage);
      await store.create(personalTask);

      const full: KeyValueStorage = {
        getItem: browserStorage.getItem,
        setItem: () => {
          throw new DOMException('Quota exceeded', 'QuotaExceededError');
        },
      };
      await expect(
        new LocalStorageTaskStore(full).create(buildTask({ id: 'p-2', workspaceId: 'personal' })),
      ).rejects.toThrow(StorageError);

      expect(await store.list('personal')).toEqual([personalTask]);
    });

    it('keeps the original error as the cause for logging', async () => {
      const failure = await new LocalStorageTaskStore(blocked).list('personal').catch((e) => e);
      expect(failure.cause).toBeInstanceOf(Error);
    });
  });
});

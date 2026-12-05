import {
  PermissionError,
  RepositoryError,
  TaskLimitError,
  TaskNotFoundError,
  ValidationError,
} from '@/domain/errors';
import { toDateKey } from '@/domain/due-date';
import { buildTask } from '@/test/fixtures';
import { createTestPlanner, validInput } from '@/test/test-planner';
import type { TaskActor } from './task-service';

const owner: TaskActor = { workspaceId: 'team', role: 'owner' };
const member: TaskActor = { workspaceId: 'team', role: 'member' };
const guest: TaskActor = { workspaceId: 'team', role: 'guest' };

describe('TaskService', () => {
  describe('creating a task', () => {
    it('lets an Owner and a Member create tasks', async () => {
      const { service } = createTestPlanner();

      const byOwner = await service.create(owner, validInput);
      const byMember = await service.create(member, { ...validInput, title: 'Second' });

      expect(byOwner).toMatchObject({ id: 'task-1', workspaceId: 'team', title: 'Write report' });
      expect(byMember.id).toBe('task-2');
      expect(await service.list('team')).toHaveLength(2);
    });

    it('stamps the new task with its creation and update time', async () => {
      const { service } = createTestPlanner();
      const task = await service.create(owner, validInput);
      expect(task.createdAt).toBe('2026-12-04T10:00:00.000Z');
      expect(task.updatedAt).toBe('2026-12-04T10:00:00.000Z');
    });

    it('trims the title', async () => {
      const { service } = createTestPlanner();
      const task = await service.create(owner, { ...validInput, title: '  Spaced out  ' });
      expect(task.title).toBe('Spaced out');
    });

    it('refuses a Guest and saves nothing', async () => {
      const { service } = createTestPlanner();

      await expect(service.create(guest, validInput)).rejects.toThrow(PermissionError);

      expect(await service.list('team')).toEqual([]);
    });

    it('ignores the selected role in Personal, where you always have full access', async () => {
      const { service } = createTestPlanner();
      const guestInPersonal: TaskActor = { workspaceId: 'personal', role: 'guest' };

      await expect(service.create(guestInPersonal, validInput)).resolves.toMatchObject({
        workspaceId: 'personal',
      });
    });

    it('rejects invalid input with a ValidationError and saves nothing', async () => {
      const { service } = createTestPlanner();

      await expect(service.create(owner, { ...validInput, title: '' })).rejects.toThrow(
        ValidationError,
      );

      expect(await service.list('team')).toEqual([]);
    });

    it('checks permission before validation, so a Guest learns nothing about the form', async () => {
      const { service } = createTestPlanner();
      await expect(service.create(guest, { title: '' })).rejects.toThrow(PermissionError);
    });
  });

  describe('the task limit', () => {
    async function fillTeam(service: ReturnType<typeof createTestPlanner>['service']) {
      for (let i = 1; i <= 5; i++) {
        await service.create(owner, { ...validInput, title: `Task ${i}` });
      }
    }

    it('accepts five tasks and refuses the sixth', async () => {
      const { service } = createTestPlanner();
      await fillTeam(service);

      await expect(service.create(owner, validInput)).rejects.toThrow(TaskLimitError);

      expect(await service.list('team')).toHaveLength(5);
    });

    it('lets only one of two simultaneous creates through when one slot is left', async () => {
      const { service } = createTestPlanner();
      for (let i = 1; i <= 4; i++) {
        await service.create(owner, { ...validInput, title: `Task ${i}` });
      }

      const results = await Promise.allSettled([
        service.create(owner, { ...validInput, title: 'A' }),
        service.create(member, { ...validInput, title: 'B' }),
      ]);

      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
      expect(await service.list('team')).toHaveLength(5);
    });

    it('counts Personal and Team separately', async () => {
      const { service } = createTestPlanner();
      await fillTeam(service);

      await expect(
        service.create({ workspaceId: 'personal', role: 'owner' }, validInput),
      ).resolves.toBeTruthy();
    });

    it('frees a slot when a task is deleted', async () => {
      const { service } = createTestPlanner();
      await fillTeam(service);
      const [first] = await service.list('team');

      await service.remove(owner, first.id);

      await expect(service.create(owner, validInput)).resolves.toBeTruthy();
    });
  });

  describe('workspace isolation', () => {
    it('never mixes tasks between Personal and Team', async () => {
      const { service } = createTestPlanner();
      await service.create(
        { workspaceId: 'personal', role: 'owner' },
        { ...validInput, title: 'Mine' },
      );
      await service.create(owner, { ...validInput, title: 'Ours' });

      expect((await service.list('personal')).map((task) => task.title)).toEqual(['Mine']);
      expect((await service.list('team')).map((task) => task.title)).toEqual(['Ours']);
    });

    it('treats a task from the other workspace as not found when editing or completing it', async () => {
      const { service } = createTestPlanner();
      const teamTask = await service.create(owner, validInput);
      const inPersonal: TaskActor = { workspaceId: 'personal', role: 'owner' };

      await expect(service.update(inPersonal, teamTask, validInput)).rejects.toThrow(
        TaskNotFoundError,
      );
      await expect(service.toggleDone(inPersonal, teamTask)).rejects.toThrow(TaskNotFoundError);

      expect((await service.list('team'))[0]).toEqual(teamTask);
    });

    it('cannot delete another workspace’s task by id', async () => {
      const { service } = createTestPlanner();
      const teamTask = await service.create(owner, validInput);

      await expect(
        service.remove({ workspaceId: 'personal', role: 'owner' }, teamTask.id),
      ).rejects.toThrow(TaskNotFoundError);

      expect(await service.list('team')).toHaveLength(1);
    });
  });

  describe('editing a task', () => {
    it('lets an Owner and a Member edit, keeping the id and creation time', async () => {
      const { service } = createTestPlanner();
      const task = await service.create(owner, validInput);

      const edited = await service.update(member, task, {
        title: 'Write final report',
        dueDate: '2026-12-20',
        status: 'doing',
      });

      expect(edited).toMatchObject({
        id: task.id,
        createdAt: task.createdAt,
        title: 'Write final report',
        dueDate: '2026-12-20',
        status: 'doing',
      });
      expect(await service.list('team')).toEqual([edited]);
    });

    it('refuses a Guest and leaves the task unchanged', async () => {
      const { service } = createTestPlanner();
      const task = await service.create(owner, validInput);

      await expect(service.update(guest, task, { ...validInput, title: 'Hacked' })).rejects.toThrow(
        PermissionError,
      );

      expect(await service.list('team')).toEqual([task]);
    });

    it('rejects invalid input and leaves the task unchanged', async () => {
      const { service } = createTestPlanner();
      const task = await service.create(owner, validInput);

      await expect(service.update(owner, task, { ...validInput, dueDate: 'soon' })).rejects.toThrow(
        ValidationError,
      );

      expect(await service.list('team')).toEqual([task]);
    });

    it('reports a task that was deleted in the meantime', async () => {
      const { service } = createTestPlanner();
      const task = await service.create(owner, validInput);
      await service.remove(owner, task.id);

      await expect(service.update(owner, task, validInput)).rejects.toThrow(TaskNotFoundError);
    });
  });

  describe('due dates in the past', () => {
    // The test planner's clock is 4 December 2026, 10:00 UTC. Taken in the machine's own time
    // zone, like the service does, so these tests hold wherever they run.
    const today = toDateKey(new Date('2026-12-04T10:00:00.000Z'));
    const yesterday = toDateKey(new Date(new Date('2026-12-04T10:00:00.000Z').getTime() - 864e5));

    it('refuses a new task that is due before today, and saves nothing', async () => {
      const { service } = createTestPlanner();

      const error = await service
        .create(owner, { ...validInput, dueDate: yesterday })
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).fieldErrors).toEqual({
        dueDate: 'Choose today or a later date.',
      });
      expect(await service.list('team')).toEqual([]);
    });

    it('accepts a new task that is due today', async () => {
      const { service } = createTestPlanner();
      const task = await service.create(owner, { ...validInput, dueDate: today });
      expect(task.dueDate).toBe(today);
    });

    it('refuses moving a task to a day that has gone', async () => {
      const { service } = createTestPlanner();
      const task = await service.create(owner, validInput);

      await expect(
        service.update(owner, task, { ...validInput, dueDate: yesterday }),
      ).rejects.toThrow(ValidationError);
      expect(await service.list('team')).toEqual([task]);
    });

    it('lets an overdue task be edited while keeping its old date', async () => {
      const { service, store } = createTestPlanner();
      const overdue = buildTask({ id: 'old', workspaceId: 'team', dueDate: '2026-11-01' });
      await store.create(overdue);

      const edited = await service.update(owner, overdue, {
        title: 'Renamed',
        dueDate: '2026-11-01',
        status: 'doing',
      });

      expect(edited).toMatchObject({ title: 'Renamed', dueDate: '2026-11-01' });
    });

    it('lets an overdue task be completed', async () => {
      const { service, store } = createTestPlanner();
      const overdue = buildTask({ id: 'old', workspaceId: 'team', dueDate: '2026-11-01' });
      await store.create(overdue);

      const done = await service.toggleDone(owner, overdue);

      expect(done.status).toBe('done');
    });
  });

  describe('completing a task', () => {
    it('marks a task Done and back to To do again', async () => {
      const { service } = createTestPlanner();
      const task = await service.create(member, validInput);

      const done = await service.toggleDone(member, task);
      expect(done.status).toBe('done');

      const reopened = await service.toggleDone(member, done);
      expect(reopened.status).toBe('todo');
    });

    it('refuses a Guest', async () => {
      const { service } = createTestPlanner();
      const task = await service.create(owner, validInput);

      await expect(service.toggleDone(guest, task)).rejects.toThrow(PermissionError);

      expect((await service.list('team'))[0].status).toBe('todo');
    });
  });

  describe('deleting a task', () => {
    it('lets an Owner delete', async () => {
      const { service } = createTestPlanner();
      const task = await service.create(owner, validInput);

      await service.remove(owner, task.id);

      expect(await service.list('team')).toEqual([]);
    });

    it.each([
      ['Member', member],
      ['Guest', guest],
    ])('refuses a %s and keeps the task', async (_label, actor) => {
      const { service } = createTestPlanner();
      const task = await service.create(owner, validInput);

      await expect(service.remove(actor, task.id)).rejects.toThrow(PermissionError);

      expect(await service.list('team')).toHaveLength(1);
    });

    it('lets you delete in Personal whatever role is selected', async () => {
      const { service } = createTestPlanner();
      const personalMember: TaskActor = { workspaceId: 'personal', role: 'member' };
      const task = await service.create(personalMember, validInput);

      await service.remove(personalMember, task.id);

      expect(await service.list('personal')).toEqual([]);
    });

    it('reports a task that is already gone', async () => {
      const { service } = createTestPlanner();
      await expect(service.remove(owner, 'missing')).rejects.toThrow(TaskNotFoundError);
    });
  });

  describe('when the API fails', () => {
    it('saves nothing for a failed create, and the retry creates it exactly once', async () => {
      const { service, failNext } = createTestPlanner();
      failNext();

      await expect(service.create(owner, validInput)).rejects.toThrow(RepositoryError);
      expect(await service.list('team')).toEqual([]);

      await service.create(owner, validInput);
      expect(await service.list('team')).toHaveLength(1);
    });

    it('leaves a task untouched when a failed edit, completion or delete is retried', async () => {
      const { service, failNext } = createTestPlanner();
      const task = await service.create(owner, validInput);

      failNext(3);
      await expect(service.update(owner, task, { ...validInput, title: 'New' })).rejects.toThrow(
        RepositoryError,
      );
      await expect(service.toggleDone(owner, task)).rejects.toThrow(RepositoryError);
      await expect(service.remove(owner, task.id)).rejects.toThrow(RepositoryError);

      expect(await service.list('team')).toEqual([task]);
    });
  });

  describe('overlapping actions', () => {
    it('keeps every successful change when actions on different tasks finish together', async () => {
      const { service, store } = createTestPlanner();
      const first = await service.create(owner, { ...validInput, title: 'First' });
      const second = await service.create(owner, { ...validInput, title: 'Second' });
      const third = await service.create(owner, { ...validInput, title: 'Third' });

      await Promise.all([
        service.toggleDone(owner, first),
        service.update(owner, second, { ...validInput, title: 'Second, renamed' }),
        service.remove(owner, third.id),
      ]);

      const saved = await store.list('team');
      expect(saved.map((task) => [task.title, task.status])).toEqual([
        ['First', 'done'],
        ['Second, renamed', 'todo'],
      ]);
    });
  });

  it('survives a page refresh: a new service over the same storage sees the tasks', async () => {
    const before = createTestPlanner();
    await before.service.create(owner, validInput);

    const afterRefresh = createTestPlanner();

    expect(await afterRefresh.service.list('team')).toHaveLength(1);
  });

  it('reads tasks regardless of role, since every role may view', async () => {
    const { service, store } = createTestPlanner();
    await store.create(buildTask({ id: 'seeded', workspaceId: 'team' }));

    expect(await service.list('team')).toHaveLength(1);
  });
});

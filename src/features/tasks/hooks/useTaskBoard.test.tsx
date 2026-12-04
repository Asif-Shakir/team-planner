import { StrictMode, type ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { buildTask } from '@/test/fixtures';
import { createGate, inAct } from '@/test/async-helpers';
import { createTestPlanner, validInput } from '@/test/test-planner';
import type { TaskActor } from '../task-service';
import { useTaskBoard } from './useTaskBoard';

const owner: TaskActor = { workspaceId: 'team', role: 'owner' };
const member: TaskActor = { workspaceId: 'team', role: 'member' };
const guest: TaskActor = { workspaceId: 'team', role: 'guest' };

/** Renders the board over a planner, optionally with tasks already saved in Team. */
async function setup(options: { seed?: string[]; strict?: boolean; gate?: boolean } = {}) {
  const gate = createGate();
  const planner = createTestPlanner({ wait: options.gate ? gate.wait : undefined });

  for (const id of options.seed ?? []) {
    await planner.store.create(buildTask({ id, workspaceId: 'team', title: `Task ${id}` }));
  }

  const wrapper = options.strict
    ? ({ children }: { children: ReactNode }) => <StrictMode>{children}</StrictMode>
    : undefined;
  const hook = renderHook(() => useTaskBoard(planner.service), { wrapper });
  return { ...planner, ...hook, gate };
}

async function setupReady(options: Parameters<typeof setup>[0] = {}) {
  const view = await setup(options);
  await waitFor(() => {
    expect(view.result.current.state.personal.status).toBe('ready');
    expect(view.result.current.state.team.status).toBe('ready');
  });
  return view;
}

describe('useTaskBoard', () => {
  describe('loading', () => {
    it('starts loading both workspaces, then shows each one’s own tasks', async () => {
      const { result, store } = await setup();
      await store.create(buildTask({ id: 'p', workspaceId: 'personal' }));
      expect(result.current.state.personal.status).toBe('loading');
      expect(result.current.state.team.status).toBe('loading');

      await waitFor(() => expect(result.current.state.team.status).toBe('ready'));

      expect(result.current.state.team.tasks).toEqual([]);
    });

    it('keeps the two workspaces’ tasks apart', async () => {
      const planner = createTestPlanner();
      await planner.store.create(buildTask({ id: 'p', workspaceId: 'personal' }));
      await planner.store.create(buildTask({ id: 't', workspaceId: 'team' }));

      const { result } = renderHook(() => useTaskBoard(planner.service));
      await waitFor(() => expect(result.current.state.team.status).toBe('ready'));

      expect(result.current.state.personal.tasks.map((task) => task.id)).toEqual(['p']);
      expect(result.current.state.team.tasks.map((task) => task.id)).toEqual(['t']);
    });

    it('sends one request per workspace even when React runs effects twice', async () => {
      const planner = createTestPlanner();
      const list = vi.spyOn(planner.store, 'list');

      const { result } = renderHook(() => useTaskBoard(planner.service), {
        wrapper: ({ children }) => <StrictMode>{children}</StrictMode>,
      });
      await waitFor(() => expect(result.current.state.team.status).toBe('ready'));

      expect(list).toHaveBeenCalledTimes(2);
    });

    it('shows an error per workspace when the API fails, and Retry recovers just that one', async () => {
      const planner = createTestPlanner();
      planner.failNext(2);

      const { result } = renderHook(() => useTaskBoard(planner.service));
      await waitFor(() => {
        expect(result.current.state.personal.status).toBe('error');
        expect(result.current.state.team.status).toBe('error');
      });
      expect(result.current.state.team.error).toMatchObject({
        kind: 'network',
        retryable: true,
        title: 'We couldn’t load your tasks',
      });

      await inAct(() => result.current.load('personal'));

      expect(result.current.state.personal.status).toBe('ready');
      expect(result.current.state.personal.error).toBeNull();
      expect(result.current.state.team.status).toBe('error');
    });

    it('shows loading again while a retry is running', async () => {
      const planner = createTestPlanner();
      planner.failNext(2);
      const { result } = renderHook(() => useTaskBoard(planner.service));
      await waitFor(() => expect(result.current.state.team.status).toBe('error'));

      let retry!: Promise<void>;
      act(() => {
        retry = result.current.load('team');
      });
      expect(result.current.state.team.status).toBe('loading');

      await act(async () => retry);
      expect(result.current.state.team.status).toBe('ready');
    });
  });

  describe('creating', () => {
    it('adds the new task to its workspace and returns it', async () => {
      const { result } = await setupReady();

      const outcome = await inAct(() => result.current.createTask(owner, validInput));

      expect(outcome).toMatchObject({ ok: true, value: { title: 'Write report' } });
      expect(result.current.state.team.tasks).toHaveLength(1);
      expect(result.current.state.personal.tasks).toHaveLength(0);
    });

    it('returns field messages for invalid input and adds nothing', async () => {
      const { result } = await setupReady();

      const outcome = await inAct(() =>
        result.current.createTask(owner, { ...validInput, title: '' }),
      );

      expect(outcome).toMatchObject({
        ok: false,
        error: { kind: 'validation', fieldErrors: { title: 'Enter a task title.' } },
      });
      expect(result.current.state.team.tasks).toHaveLength(0);
    });

    it('returns a retryable error when the API fails, and the retry succeeds once', async () => {
      const { result, failNext } = await setupReady();
      failNext();

      const failed = await inAct(() => result.current.createTask(owner, validInput));
      expect(failed).toMatchObject({
        ok: false,
        error: { kind: 'network', retryable: true, title: 'Couldn’t save this task' },
      });
      expect(result.current.state.team.tasks).toHaveLength(0);

      const retried = await inAct(() => result.current.createTask(owner, validInput));
      expect(retried.ok).toBe(true);
      expect(result.current.state.team.tasks).toHaveLength(1);
    });

    it('refuses the sixth task with the upgrade message', async () => {
      const { result } = await setupReady({ seed: ['1', '2', '3', '4', '5'] });
      await inAct(() => result.current.load('team'));

      const outcome = await inAct(() => result.current.createTask(owner, validInput));

      expect(outcome).toMatchObject({ ok: false, error: { kind: 'limit' } });
      expect(result.current.state.team.tasks).toHaveLength(5);
    });

    it('refuses a Guest', async () => {
      const { result } = await setupReady();

      const outcome = await inAct(() => result.current.createTask(guest, validInput));

      expect(outcome).toMatchObject({ ok: false, error: { kind: 'permission' } });
      expect(result.current.state.team.tasks).toHaveLength(0);
    });
  });

  describe('changing a task', () => {
    it('marks the task as saving, then clears it and shows the new status', async () => {
      const { result, gate } = await setupReady({ seed: ['a'], gate: true });
      const [task] = result.current.state.team.tasks;
      expect(task.status).toBe('todo');

      gate.hold();
      let request!: Promise<unknown>;
      act(() => {
        request = result.current.toggleDone(member, task);
      });
      expect(result.current.state.team.pending).toEqual({ a: 'toggle' });
      expect(result.current.state.team.tasks[0].status).toBe('todo');

      await act(async () => {
        gate.release();
        await request;
      });

      expect(result.current.state.team.pending).toEqual({});
      expect(result.current.state.team.tasks[0].status).toBe('done');
    });

    it('keeps the old status, says so, and clears the saving mark when the API fails', async () => {
      const { result, failNext } = await setupReady({ seed: ['a'] });
      const [task] = result.current.state.team.tasks;
      failNext();

      const outcome = await inAct(() => result.current.toggleDone(member, task));

      expect(outcome).toMatchObject({
        ok: false,
        error: {
          kind: 'network',
          message: '“Task a” is still To do. Check your connection and try again.',
        },
      });
      expect(result.current.state.team.tasks[0].status).toBe('todo');
      expect(result.current.state.team.pending).toEqual({});
    });

    it('lets different tasks be saved at the same time without losing either result', async () => {
      const { result, gate } = await setupReady({ seed: ['a', 'b'], gate: true });
      const [first, second] = result.current.state.team.tasks;

      gate.hold();
      let requests!: Promise<unknown>[];
      act(() => {
        requests = [
          result.current.toggleDone(owner, first),
          result.current.updateTask(owner, second, { ...validInput, title: 'Renamed' }),
        ];
      });
      expect(result.current.state.team.pending).toEqual({ a: 'toggle', b: 'update' });

      await act(async () => {
        gate.release();
        await Promise.all(requests);
      });

      const [a, b] = result.current.state.team.tasks;
      expect([a.status, b.title]).toEqual(['done', 'Renamed']);
      expect(result.current.state.team.pending).toEqual({});
    });

    it('ignores a second action on a task that is still saving, sending only one request', async () => {
      const { result, gate, store } = await setupReady({ seed: ['a'], gate: true });
      const [task] = result.current.state.team.tasks;
      const save = vi.spyOn(store, 'update');

      gate.hold();
      let first!: Promise<unknown>;
      let second!: Promise<{ ok: boolean; error?: { kind: string } }>;
      act(() => {
        first = result.current.toggleDone(owner, task);
        second = result.current.toggleDone(owner, task);
      });

      await expect(second).resolves.toMatchObject({ ok: false, error: { kind: 'busy' } });

      await act(async () => {
        gate.release();
        await first;
      });
      expect(save).toHaveBeenCalledTimes(1);
      expect(result.current.state.team.tasks[0].status).toBe('done');
    });

    it('edits a task', async () => {
      const { result } = await setupReady({ seed: ['a'] });
      const [task] = result.current.state.team.tasks;

      const outcome = await inAct(() =>
        result.current.updateTask(owner, task, { ...validInput, title: 'Edited', status: 'doing' }),
      );

      expect(outcome.ok).toBe(true);
      expect(result.current.state.team.tasks[0]).toMatchObject({
        title: 'Edited',
        status: 'doing',
      });
    });

    it('refuses a Guest and leaves the task as it was', async () => {
      const { result } = await setupReady({ seed: ['a'] });
      const [task] = result.current.state.team.tasks;

      const outcome = await inAct(() => result.current.toggleDone(guest, task));

      expect(outcome).toMatchObject({ ok: false, error: { kind: 'permission' } });
      expect(result.current.state.team.tasks).toEqual([task]);
      expect(result.current.state.team.pending).toEqual({});
    });
  });

  describe('deleting', () => {
    it('removes the task for an Owner', async () => {
      const { result } = await setupReady({ seed: ['a', 'b'] });
      const [task] = result.current.state.team.tasks;

      const outcome = await inAct(() => result.current.removeTask(owner, task));

      expect(outcome.ok).toBe(true);
      expect(result.current.state.team.tasks.map((t) => t.id)).toEqual(['b']);
    });

    it('refuses a Member and keeps the task', async () => {
      const { result } = await setupReady({ seed: ['a'] });
      const [task] = result.current.state.team.tasks;

      const outcome = await inAct(() => result.current.removeTask(member, task));

      expect(outcome).toMatchObject({ ok: false, error: { kind: 'permission' } });
      expect(result.current.state.team.tasks).toHaveLength(1);
    });

    it('keeps the task and offers a retry when the API fails', async () => {
      const { result, failNext } = await setupReady({ seed: ['a'] });
      const [task] = result.current.state.team.tasks;
      failNext();

      const outcome = await inAct(() => result.current.removeTask(owner, task));

      expect(outcome).toMatchObject({
        ok: false,
        error: { kind: 'network', title: 'Couldn’t delete this task', retryable: true },
      });
      expect(result.current.state.team.tasks).toHaveLength(1);

      const retried = await inAct(() => result.current.removeTask(owner, task));
      expect(retried.ok).toBe(true);
      expect(result.current.state.team.tasks).toHaveLength(0);
    });
  });
});

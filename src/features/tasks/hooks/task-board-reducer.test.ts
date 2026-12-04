import { buildTask } from '@/test/fixtures';
import type { UserFacingError } from '../user-facing-error';
import {
  initialTaskBoardState,
  taskBoardReducer,
  type TaskBoardAction,
  type TaskBoardState,
} from './task-board-reducer';

const error: UserFacingError = {
  kind: 'network',
  title: 'We couldn’t load your tasks',
  message: 'Try again.',
  retryable: true,
};

const personalTask = buildTask({ id: 'p-1', workspaceId: 'personal' });
const teamTask = buildTask({ id: 't-1', workspaceId: 'team' });

function run(actions: TaskBoardAction[], from: TaskBoardState = initialTaskBoardState) {
  return actions.reduce(taskBoardReducer, from);
}

describe('taskBoardReducer', () => {
  it('starts with both workspaces loading and empty', () => {
    for (const workspaceId of ['personal', 'team'] as const) {
      expect(initialTaskBoardState[workspaceId]).toEqual({
        status: 'loading',
        tasks: [],
        error: null,
        pending: {},
      });
    }
  });

  describe('loading', () => {
    it('stores the loaded tasks and becomes ready, for that workspace only', () => {
      const state = run([
        { type: 'load-succeeded', workspaceId: 'personal', tasks: [personalTask] },
      ]);

      expect(state.personal).toMatchObject({ status: 'ready', tasks: [personalTask] });
      expect(state.team.status).toBe('loading');
    });

    it('records a failure with its message, and a retry goes back to loading', () => {
      const failed = run([{ type: 'load-failed', workspaceId: 'team', error }]);
      expect(failed.team).toMatchObject({ status: 'error', error });

      const retrying = run([{ type: 'load-started', workspaceId: 'team' }], failed);
      expect(retrying.team).toMatchObject({ status: 'loading', error: null });
    });

    it('ignores a late result once the workspace has already loaded', () => {
      const ready = run([
        { type: 'load-succeeded', workspaceId: 'personal', tasks: [personalTask] },
      ]);
      const created = run(
        [{ type: 'task-created', task: buildTask({ id: 'p-2', workspaceId: 'personal' }) }],
        ready,
      );

      const afterStaleResult = run(
        [{ type: 'load-succeeded', workspaceId: 'personal', tasks: [personalTask] }],
        created,
      );

      expect(afterStaleResult.personal.tasks).toHaveLength(2);
    });

    it('ignores a late failure once the workspace has already loaded', () => {
      const ready = run([{ type: 'load-succeeded', workspaceId: 'personal', tasks: [] }]);
      const after = run([{ type: 'load-failed', workspaceId: 'personal', error }], ready);
      expect(after.personal.status).toBe('ready');
    });
  });

  describe('changing tasks', () => {
    const loaded = run([
      { type: 'load-succeeded', workspaceId: 'personal', tasks: [personalTask] },
      { type: 'load-succeeded', workspaceId: 'team', tasks: [teamTask] },
    ]);

    it('adds a created task to its own workspace only', () => {
      const created = buildTask({ id: 'p-2', workspaceId: 'personal' });
      const state = run([{ type: 'task-created', task: created }], loaded);

      expect(state.personal.tasks).toEqual([personalTask, created]);
      expect(state.team.tasks).toEqual([teamTask]);
    });

    it('does not add the same task twice', () => {
      const state = run([{ type: 'task-created', task: personalTask }], loaded);
      expect(state.personal.tasks).toHaveLength(1);
    });

    it('replaces an updated task and leaves the others alone', () => {
      const other = buildTask({ id: 'p-2', workspaceId: 'personal' });
      const two = run([{ type: 'task-created', task: other }], loaded);
      const edited = { ...personalTask, title: 'Renamed' };

      const state = run([{ type: 'task-updated', task: edited }], two);

      expect(state.personal.tasks).toEqual([edited, other]);
    });

    it('ignores an update for a task that is no longer in the list', () => {
      const state = run([{ type: 'task-updated', task: { ...personalTask, id: 'gone' } }], loaded);
      expect(state.personal.tasks).toEqual([personalTask]);
    });

    it('removes a deleted task', () => {
      const state = run([{ type: 'task-removed', workspaceId: 'personal', taskId: 'p-1' }], loaded);
      expect(state.personal.tasks).toEqual([]);
      expect(state.team.tasks).toEqual([teamTask]);
    });

    it('keeps results that finish in any order: none undoes another', () => {
      const other = buildTask({ id: 'p-2', workspaceId: 'personal' });
      const start = run([{ type: 'task-created', task: other }], loaded);

      const state = run(
        [
          { type: 'task-updated', task: { ...other, status: 'done' } },
          { type: 'task-removed', workspaceId: 'personal', taskId: 'p-1' },
          { type: 'task-updated', task: { ...other, title: 'Renamed', status: 'done' } },
        ],
        start,
      );

      expect(state.personal.tasks).toEqual([{ ...other, title: 'Renamed', status: 'done' }]);
    });

    it('never changes the state it was given', () => {
      const frozen = structuredClone(loaded);
      run([{ type: 'task-removed', workspaceId: 'personal', taskId: 'p-1' }], loaded);
      expect(loaded).toEqual(frozen);
    });
  });

  describe('tasks with a request in flight', () => {
    it('tracks what each task is doing, independently', () => {
      const state = run([
        { type: 'pending-started', workspaceId: 'personal', taskId: 'a', action: 'toggle' },
        { type: 'pending-started', workspaceId: 'personal', taskId: 'b', action: 'delete' },
      ]);
      expect(state.personal.pending).toEqual({ a: 'toggle', b: 'delete' });

      const after = run(
        [{ type: 'pending-finished', workspaceId: 'personal', taskId: 'a' }],
        state,
      );
      expect(after.personal.pending).toEqual({ b: 'delete' });
    });

    it('does not mix up the same task id in two workspaces', () => {
      const state = run([
        { type: 'pending-started', workspaceId: 'personal', taskId: 'same', action: 'update' },
        { type: 'pending-started', workspaceId: 'team', taskId: 'same', action: 'delete' },
        { type: 'pending-finished', workspaceId: 'team', taskId: 'same' },
      ]);

      expect(state.personal.pending).toEqual({ same: 'update' });
      expect(state.team.pending).toEqual({});
    });
  });
});

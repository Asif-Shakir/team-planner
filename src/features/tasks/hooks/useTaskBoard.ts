import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { Task } from '@/domain/task';
import { WORKSPACE_IDS, type WorkspaceId } from '@/domain/workspace';
import type { TaskActor, TaskService } from '../task-service';
import {
  busyError,
  toUserFacingError,
  type TaskOperation,
  type UserFacingError,
} from '../user-facing-error';
import {
  initialTaskBoardState,
  taskBoardReducer,
  type PendingAction,
  type TaskBoardState,
} from './task-board-reducer';

/**
 * What every action returns. Actions never throw: the caller checks `ok` and reacts, for
 * example by closing a dialog on success or showing the message inside it on failure.
 */
export type MutationResult<T> = { ok: true; value: T } | { ok: false; error: UserFacingError };

export interface TaskBoard {
  state: TaskBoardState;
  /** Loads (or reloads) one workspace. Used for the first load and for Retry. */
  load: (workspaceId: WorkspaceId) => Promise<void>;
  createTask: (actor: TaskActor, input: unknown) => Promise<MutationResult<Task>>;
  updateTask: (actor: TaskActor, task: Task, input: unknown) => Promise<MutationResult<Task>>;
  toggleDone: (actor: TaskActor, task: Task) => Promise<MutationResult<Task>>;
  removeTask: (actor: TaskActor, task: Task) => Promise<MutationResult<void>>;
}

/**
 * Holds the tasks of both workspaces and runs every action against the service.
 *
 * Loading starts for both workspaces as soon as the board mounts, because the sidebar
 * shows each workspace's count. Each workspace has its own loading and error state, so one
 * failing never blocks the other.
 */
export function useTaskBoard(service: TaskService): TaskBoard {
  const [state, dispatch] = useReducer(taskBoardReducer, initialTaskBoardState);
  const loadsInFlight = useRef(new Map<WorkspaceId, Promise<void>>());
  const tasksBusy = useRef(new Set<string>());

  const load = useCallback(
    (workspaceId: WorkspaceId): Promise<void> => {
      // React can run an effect twice in development. Sharing the request in flight keeps
      // that from sending duplicates, where one could fail while the other succeeds.
      const running = loadsInFlight.current.get(workspaceId);
      if (running) return running;

      dispatch({ type: 'load-started', workspaceId });
      const request = service
        .list(workspaceId)
        .then((tasks) => dispatch({ type: 'load-succeeded', workspaceId, tasks }))
        .catch((error: unknown) =>
          dispatch({
            type: 'load-failed',
            workspaceId,
            error: toUserFacingError(error, 'load'),
          }),
        )
        .finally(() => loadsInFlight.current.delete(workspaceId));
      loadsInFlight.current.set(workspaceId, request);
      return request;
    },
    [service],
  );

  useEffect(() => {
    WORKSPACE_IDS.forEach((workspaceId) => void load(workspaceId));
  }, [load]);

  const createTask = useCallback(
    async (actor: TaskActor, input: unknown): Promise<MutationResult<Task>> => {
      try {
        const task = await service.create(actor, input);
        dispatch({ type: 'task-created', task });
        return { ok: true, value: task };
      } catch (error) {
        return { ok: false, error: toUserFacingError(error, 'create') };
      }
    },
    [service],
  );

  /** Runs one action on one task, locking that task's controls until it finishes. */
  const runOnTask = useCallback(
    async <T>(
      task: Task,
      action: PendingAction,
      operation: TaskOperation,
      run: () => Promise<T>,
      onSuccess: (value: T) => void,
    ): Promise<MutationResult<T>> => {
      const key = `${task.workspaceId}:${task.id}`;
      if (tasksBusy.current.has(key)) return { ok: false, error: busyError() };

      tasksBusy.current.add(key);
      dispatch({ type: 'pending-started', workspaceId: task.workspaceId, taskId: task.id, action });
      try {
        const value = await run();
        onSuccess(value);
        return { ok: true, value };
      } catch (error) {
        return { ok: false, error: toUserFacingError(error, operation, task) };
      } finally {
        tasksBusy.current.delete(key);
        dispatch({ type: 'pending-finished', workspaceId: task.workspaceId, taskId: task.id });
      }
    },
    [],
  );

  const updateTask = useCallback(
    (actor: TaskActor, task: Task, input: unknown) =>
      runOnTask(
        task,
        'update',
        'update',
        () => service.update(actor, task, input),
        (updated) => dispatch({ type: 'task-updated', task: updated }),
      ),
    [service, runOnTask],
  );

  const toggleDone = useCallback(
    (actor: TaskActor, task: Task) =>
      runOnTask(
        task,
        'toggle',
        'toggle',
        () => service.toggleDone(actor, task),
        (updated) => dispatch({ type: 'task-updated', task: updated }),
      ),
    [service, runOnTask],
  );

  const removeTask = useCallback(
    (actor: TaskActor, task: Task) =>
      runOnTask(
        task,
        'delete',
        'delete',
        () => service.remove(actor, task.id),
        () => dispatch({ type: 'task-removed', workspaceId: task.workspaceId, taskId: task.id }),
      ),
    [service, runOnTask],
  );

  return { state, load, createTask, updateTask, toggleDone, removeTask };
}

import type { Task } from '@/domain/task';
import { WORKSPACE_IDS, type WorkspaceId } from '@/domain/workspace';
import type { UserFacingError } from '../user-facing-error';

export type PendingAction = 'update' | 'toggle' | 'delete';

export interface WorkspaceTasksState {
  status: 'loading' | 'ready' | 'error';
  tasks: readonly Task[];
  error: UserFacingError | null;
  pending: Readonly<Record<string, PendingAction>>;
}

export type TaskBoardState = Readonly<Record<WorkspaceId, WorkspaceTasksState>>;

export type TaskBoardAction =
  | { type: 'load-started'; workspaceId: WorkspaceId }
  | { type: 'load-succeeded'; workspaceId: WorkspaceId; tasks: Task[] }
  | { type: 'load-failed'; workspaceId: WorkspaceId; error: UserFacingError }
  | { type: 'task-created'; task: Task }
  | { type: 'task-updated'; task: Task }
  | { type: 'task-removed'; workspaceId: WorkspaceId; taskId: string }
  | { type: 'pending-started'; workspaceId: WorkspaceId; taskId: string; action: PendingAction }
  | { type: 'pending-finished'; workspaceId: WorkspaceId; taskId: string };

const initialWorkspaceState: WorkspaceTasksState = {
  status: 'loading',
  tasks: [],
  error: null,
  pending: {},
};

export const initialTaskBoardState: TaskBoardState = Object.fromEntries(
  WORKSPACE_IDS.map((id) => [id, initialWorkspaceState]),
) as Record<WorkspaceId, WorkspaceTasksState>;

export function taskBoardReducer(state: TaskBoardState, action: TaskBoardAction): TaskBoardState {
  switch (action.type) {
    case 'load-started':
      return patch(state, action.workspaceId, { status: 'loading', error: null });

    case 'load-succeeded':
      if (state[action.workspaceId].status !== 'loading') return state;
      return patch(state, action.workspaceId, {
        status: 'ready',
        tasks: action.tasks,
        error: null,
      });

    case 'load-failed':
      if (state[action.workspaceId].status !== 'loading') return state;
      return patch(state, action.workspaceId, { status: 'error', error: action.error });

    case 'task-created': {
      const { tasks } = state[action.task.workspaceId];
      if (tasks.some((task) => task.id === action.task.id)) return state;
      return patch(state, action.task.workspaceId, { tasks: [...tasks, action.task] });
    }

    case 'task-updated': {
      const { tasks } = state[action.task.workspaceId];
      return patch(state, action.task.workspaceId, {
        tasks: tasks.map((task) => (task.id === action.task.id ? action.task : task)),
      });
    }

    case 'task-removed': {
      const { tasks } = state[action.workspaceId];
      return patch(state, action.workspaceId, {
        tasks: tasks.filter((task) => task.id !== action.taskId),
      });
    }

    case 'pending-started': {
      const { pending } = state[action.workspaceId];
      return patch(state, action.workspaceId, {
        pending: { ...pending, [action.taskId]: action.action },
      });
    }

    case 'pending-finished': {
      const stillPending = Object.entries(state[action.workspaceId].pending).filter(
        ([taskId]) => taskId !== action.taskId,
      );
      return patch(state, action.workspaceId, { pending: Object.fromEntries(stillPending) });
    }
  }
}

function patch(
  state: TaskBoardState,
  workspaceId: WorkspaceId,
  changes: Partial<WorkspaceTasksState>,
): TaskBoardState {
  return { ...state, [workspaceId]: { ...state[workspaceId], ...changes } };
}

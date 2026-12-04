import { permissionsFor, resolveRole, type Role, type TaskPermissions } from '@/domain/permissions';
import type { Task } from '@/domain/task';
import { isAtLimit } from '@/domain/task-limit';
import type { WorkspaceId } from '@/domain/workspace';
import { useTaskPlanner } from '../TaskPlannerProvider';
import type { UserFacingError } from '../user-facing-error';
import type { MutationResult } from './useTaskBoard';
import type { PendingAction } from './task-board-reducer';

export interface WorkspaceTasks {
  status: 'loading' | 'ready' | 'error';
  tasks: readonly Task[];
  /** Why loading failed, when `status` is `error`. */
  error: UserFacingError | null;
  /** Tasks with a request in flight, by task id. */
  pending: Readonly<Record<string, PendingAction>>;
  /** The role that really applies here: always Owner in Personal, the selected one in Team. */
  role: Role;
  /** What this role may do. Components read this instead of checking roles themselves. */
  permissions: TaskPermissions;
  count: number;
  isAtLimit: boolean;
  reload: () => Promise<void>;
  create: (input: unknown) => Promise<MutationResult<Task>>;
  update: (task: Task, input: unknown) => Promise<MutationResult<Task>>;
  toggleDone: (task: Task) => Promise<MutationResult<Task>>;
  remove: (task: Task) => Promise<MutationResult<void>>;
}

/**
 * Everything a screen needs to work with one workspace: its tasks and loading state, what
 * the current role may do, and the actions already aimed at this workspace.
 */
export function useWorkspaceTasks(workspaceId: WorkspaceId): WorkspaceTasks {
  const { selectedRole, board } = useTaskPlanner();
  const { status, tasks, error, pending } = board.state[workspaceId];
  const actor = { workspaceId, role: selectedRole };
  const role = resolveRole(workspaceId, selectedRole);

  return {
    status,
    tasks,
    error,
    pending,
    role,
    permissions: permissionsFor(role),
    count: tasks.length,
    isAtLimit: isAtLimit(tasks.length),
    reload: () => board.load(workspaceId),
    create: (input) => board.createTask(actor, input),
    update: (task, input) => board.updateTask(actor, task, input),
    toggleDone: (task) => board.toggleDone(actor, task),
    remove: (task) => board.removeTask(actor, task),
  };
}

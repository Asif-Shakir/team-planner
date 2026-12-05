import type { TaskRepository } from '@/data/task-repository';
import { assertCan, resolveRole, type Role, type TaskAction } from '@/domain/permissions';
import { TaskNotFoundError } from '@/domain/errors';
import { assertDueDateNotPast, toDateKey } from '@/domain/due-date';
import { createTask, toggleDone, updateTask, type Task } from '@/domain/task';
import { validateTaskInput } from '@/domain/task-schema';
import type { WorkspaceId } from '@/domain/workspace';

/** Who is acting, and where. `role` is the one picked in the role selector. */
export interface TaskActor {
  workspaceId: WorkspaceId;
  role: Role;
}

export interface TaskServiceOptions {
  /** Replaceable so tests control the clock. */
  now?: () => Date;
  /** Replaceable so tests get predictable ids. */
  newId?: () => string;
}

/**
 * The single door for changing tasks.
 *
 * Every action goes through the same three steps, in this order:
 *   1. Permission: may this role do this here? (hiding a button is never the only guard)
 *   2. Validation: is the input acceptable?
 *   3. One call to the repository.
 *
 * Each action makes exactly one repository call, so each one costs one fake API request:
 * one second, one chance in five of failing, and a clean retry.
 *
 * The 5-task limit is enforced by the repository when it saves (see TaskRepository).
 */
export class TaskService {
  private readonly now: () => Date;
  private readonly newId: () => string;

  constructor(
    private readonly repository: TaskRepository,
    options: TaskServiceOptions = {},
  ) {
    this.now = options.now ?? (() => new Date());
    this.newId = options.newId ?? (() => crypto.randomUUID());
  }

  /** Viewing is allowed for every role, so there is no permission check here. */
  list(workspaceId: WorkspaceId): Promise<Task[]> {
    return this.repository.list(workspaceId);
  }

  async create(actor: TaskActor, rawInput: unknown): Promise<Task> {
    authorize(actor, 'create');
    const input = validateTaskInput(rawInput);
    assertDueDateNotPast(input.dueDate, toDateKey(this.now()));
    const task = createTask({
      input,
      workspaceId: actor.workspaceId,
      id: this.newId(),
      now: this.now(),
    });
    return this.repository.create(task);
  }

  async update(actor: TaskActor, task: Task, rawInput: unknown): Promise<Task> {
    authorize(actor, 'edit');
    assertInWorkspace(actor, task);
    const input = validateTaskInput(rawInput);
    // An overdue task keeps its old date when edited. Only moving it to another past day is refused.
    if (input.dueDate !== task.dueDate) assertDueDateNotPast(input.dueDate, toDateKey(this.now()));
    return this.repository.update(updateTask(task, input, this.now()));
  }

  /** The one-click complete action: Done goes back to To do, anything else becomes Done. */
  async toggleDone(actor: TaskActor, task: Task): Promise<Task> {
    authorize(actor, 'complete');
    assertInWorkspace(actor, task);
    return this.repository.update(toggleDone(task, this.now()));
  }

  async remove(actor: TaskActor, taskId: string): Promise<void> {
    authorize(actor, 'delete');
    return this.repository.remove(actor.workspaceId, taskId);
  }
}

function authorize(actor: TaskActor, action: TaskAction): void {
  assertCan(resolveRole(actor.workspaceId, actor.role), action);
}

/** A task from another workspace is treated as not found, so workspaces cannot be mixed. */
function assertInWorkspace(actor: TaskActor, task: Task): void {
  if (task.workspaceId !== actor.workspaceId) {
    throw new TaskNotFoundError(task.id);
  }
}

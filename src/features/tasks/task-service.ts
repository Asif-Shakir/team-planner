import type { TaskRepository } from '@/data/task-repository';
import { assertCan, resolveRole, type Role, type TaskAction } from '@/domain/permissions';
import { TaskNotFoundError } from '@/domain/errors';
import { assertDueDateNotPast, toDateKey } from '@/domain/due-date';
import { createTask, toggleDone, updateTask, type Task } from '@/domain/task';
import { validateTaskInput } from '@/domain/task-schema';
import type { WorkspaceId } from '@/domain/workspace';

export interface TaskActor {
  workspaceId: WorkspaceId;
  role: Role;
}

export interface TaskServiceOptions {
  now?: () => Date;
  newId?: () => string;
}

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
    if (input.dueDate !== task.dueDate) assertDueDateNotPast(input.dueDate, toDateKey(this.now()));
    return this.repository.update(updateTask(task, input, this.now()));
  }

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

function assertInWorkspace(actor: TaskActor, task: Task): void {
  if (task.workspaceId !== actor.workspaceId) {
    throw new TaskNotFoundError(task.id);
  }
}

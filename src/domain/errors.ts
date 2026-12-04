import type { TaskInput } from './task';

/**
 * Errors the application expects and knows how to show.
 *
 * The message on each error is for developers and logs. What the user reads is decided in
 * one place in the UI layer, which maps each error type to friendly text. Anything that is
 * not an AppError is an unexpected bug: it is logged and the user sees a safe fallback.
 */
export class AppError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'AppError';
  }
}

export type TaskFieldErrors = Partial<Record<keyof TaskInput, string>>;

/** The input is not acceptable. `fieldErrors` holds one message per bad field. */
export class ValidationError extends AppError {
  constructor(readonly fieldErrors: TaskFieldErrors) {
    super(`Invalid task input: ${Object.keys(fieldErrors).join(', ')}`);
    this.name = 'ValidationError';
  }
}

/** The current role may not do this action. */
export class PermissionError extends AppError {
  constructor(
    readonly action: string,
    readonly role: string,
  ) {
    super(`Role "${role}" is not allowed to ${action} tasks`);
    this.name = 'PermissionError';
  }
}

/** The workspace already holds the maximum number of tasks for the free plan. */
export class TaskLimitError extends AppError {
  constructor(readonly limit: number) {
    super(`A workspace can hold at most ${limit} tasks on the free plan`);
    this.name = 'TaskLimitError';
  }
}

/** The task to update or delete does not exist, for example it was already deleted. */
export class TaskNotFoundError extends AppError {
  constructor(readonly taskId: string) {
    super(`Task "${taskId}" was not found`);
    this.name = 'TaskNotFoundError';
  }
}

/** A request to the data source failed. The user can try again. */
export class RepositoryError extends AppError {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'RepositoryError';
  }
}

/** Browser storage is unavailable, full, or holds data that cannot be read. */
export class StorageError extends AppError {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'StorageError';
  }
}

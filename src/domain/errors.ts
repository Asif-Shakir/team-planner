import type { TaskInput } from './task';

export class AppError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'AppError';
  }
}

export type TaskFieldErrors = Partial<Record<keyof TaskInput, string>>;

export class ValidationError extends AppError {
  constructor(readonly fieldErrors: TaskFieldErrors) {
    super(`Invalid task input: ${Object.keys(fieldErrors).join(', ')}`);
    this.name = 'ValidationError';
  }
}

export class PermissionError extends AppError {
  constructor(
    readonly action: string,
    readonly role: string,
  ) {
    super(`Role "${role}" is not allowed to ${action} tasks`);
    this.name = 'PermissionError';
  }
}

export class TaskLimitError extends AppError {
  constructor(readonly limit: number) {
    super(`A workspace can hold at most ${limit} tasks on the free plan`);
    this.name = 'TaskLimitError';
  }
}

export class TaskNotFoundError extends AppError {
  constructor(readonly taskId: string) {
    super(`Task "${taskId}" was not found`);
    this.name = 'TaskNotFoundError';
  }
}

export class RepositoryError extends AppError {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'RepositoryError';
  }
}

export class StorageError extends AppError {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'StorageError';
  }
}

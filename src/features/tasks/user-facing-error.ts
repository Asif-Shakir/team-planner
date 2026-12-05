import {
  PermissionError,
  RepositoryError,
  StorageError,
  TaskLimitError,
  TaskNotFoundError,
  ValidationError,
  type TaskFieldErrors,
} from '@/domain/errors';
import { TASK_STATUS_LABELS, type Task } from '@/domain/task';

export type ErrorKind =
  | 'validation'
  | 'permission'
  | 'limit'
  | 'not-found'
  | 'network'
  | 'storage'
  | 'busy'
  | 'unexpected';

export type TaskOperation = 'load' | 'create' | 'update' | 'toggle' | 'delete';

export interface UserFacingError {
  kind: ErrorKind;
  title: string;
  message: string;
  retryable: boolean;
  fieldErrors?: TaskFieldErrors;
}

type Logger = Pick<Console, 'error'>;

export function toUserFacingError(
  error: unknown,
  operation: TaskOperation,
  task?: Task,
  logger: Logger = console,
): UserFacingError {
  if (error instanceof ValidationError) {
    return {
      kind: 'validation',
      title: 'Check the highlighted fields',
      message: 'Some details need fixing before this task can be saved.',
      retryable: false,
      fieldErrors: error.fieldErrors,
    };
  }

  if (error instanceof PermissionError) {
    return {
      kind: 'permission',
      title: 'This action isn’t available',
      message: `Your role (${capitalise(error.role)}) can’t ${error.action} tasks here. Ask a workspace owner if you need this.`,
      retryable: false,
    };
  }

  if (error instanceof TaskLimitError) {
    return {
      kind: 'limit',
      title: 'You’ve reached your free plan limit',
      message: `Your workspace currently has ${error.limit} of ${error.limit} tasks. Upgrade your plan to create more tasks.`,
      retryable: false,
    };
  }

  if (error instanceof TaskNotFoundError) {
    return {
      kind: 'not-found',
      title: 'This task no longer exists',
      message: 'It may have been deleted. Reload the list to see the latest tasks.',
      retryable: false,
    };
  }

  if (error instanceof RepositoryError) {
    return { kind: 'network', ...networkMessage(operation, task), retryable: true };
  }

  if (error instanceof StorageError) {
    return {
      kind: 'storage',
      title: 'We couldn’t reach your saved tasks',
      message:
        'Your browser is blocking site storage or has run out of space. Allow site data or free up space, then try again.',
      retryable: true,
    };
  }

  logger.error('[tasks] Unexpected error', { operation, error });
  return {
    kind: 'unexpected',
    title: 'Something went wrong',
    message: 'An unexpected error occurred. Try again, and reload the page if it keeps happening.',
    retryable: true,
  };
}

export function busyError(): UserFacingError {
  return {
    kind: 'busy',
    title: 'Please wait',
    message: 'This task is still being saved.',
    retryable: false,
  };
}

function networkMessage(
  operation: TaskOperation,
  task?: Task,
): Pick<UserFacingError, 'title' | 'message'> {
  switch (operation) {
    case 'load':
      return {
        title: 'We couldn’t load your tasks',
        message:
          'The request didn’t go through. Your tasks are safe. Check your connection and try again.',
      };
    case 'create':
    case 'update':
      return {
        title: 'Couldn’t save this task',
        message: 'Your changes are still here. Check your connection and try again.',
      };
    case 'toggle':
      return {
        title: 'Couldn’t update task',
        message: task
          ? `“${task.title}” is still ${TASK_STATUS_LABELS[task.status]}. Check your connection and try again.`
          : 'The status was not changed. Check your connection and try again.',
      };
    case 'delete':
      return {
        title: 'Couldn’t delete this task',
        message: 'Nothing was removed. Try again in a moment.',
      };
  }
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

import {
  PermissionError,
  RepositoryError,
  StorageError,
  TaskLimitError,
  TaskNotFoundError,
  ValidationError,
} from '@/domain/errors';
import { buildTask } from '@/test/fixtures';
import { busyError, toUserFacingError } from './user-facing-error';

const quietLogger = { error: vi.fn() };

describe('toUserFacingError', () => {
  it('turns a validation error into field messages for the form', () => {
    const error = new ValidationError({ title: 'Enter a task title.' });

    expect(toUserFacingError(error, 'create', undefined, quietLogger)).toMatchObject({
      kind: 'validation',
      retryable: false,
      fieldErrors: { title: 'Enter a task title.' },
    });
  });

  it('explains a permission error with the role and the action', () => {
    const result = toUserFacingError(
      new PermissionError('delete', 'member'),
      'delete',
      undefined,
      quietLogger,
    );

    expect(result.kind).toBe('permission');
    expect(result.message).toContain('Member');
    expect(result.message).toContain('delete');
    expect(result.retryable).toBe(false);
  });

  it('turns the task limit into the upgrade message from the design', () => {
    expect(toUserFacingError(new TaskLimitError(5), 'create', undefined, quietLogger)).toEqual({
      kind: 'limit',
      title: 'You’ve reached your free plan limit',
      message: 'Your workspace currently has 5 of 5 tasks. Upgrade your plan to create more tasks.',
      retryable: false,
    });
  });

  it('says a missing task no longer exists, without offering a retry', () => {
    const result = toUserFacingError(new TaskNotFoundError('x'), 'update', undefined, quietLogger);
    expect(result).toMatchObject({ kind: 'not-found', retryable: false });
  });

  describe('a failed request (offers Retry), worded per operation as in the design', () => {
    const failure = new RepositoryError('Simulated request failure');

    it.each([
      ['load', 'We couldn’t load your tasks'],
      ['create', 'Couldn’t save this task'],
      ['update', 'Couldn’t save this task'],
      ['toggle', 'Couldn’t update task'],
      ['delete', 'Couldn’t delete this task'],
    ] as const)('%s', (operation, title) => {
      const result = toUserFacingError(failure, operation, buildTask(), quietLogger);
      expect(result).toMatchObject({ kind: 'network', title, retryable: true });
    });

    it('names the task and its unchanged status when a status change fails', () => {
      const task = buildTask({ title: 'Review pricing page', status: 'todo' });
      const result = toUserFacingError(failure, 'toggle', task, quietLogger);
      expect(result.message).toBe(
        '“Review pricing page” is still To do. Check your connection and try again.',
      );
    });

    it('reassures the user that nothing was lost', () => {
      expect(toUserFacingError(failure, 'load', undefined, quietLogger).message).toContain(
        'Your tasks are safe',
      );
      expect(toUserFacingError(failure, 'delete', undefined, quietLogger).message).toContain(
        'Nothing was removed',
      );
    });
  });

  it('gives a recoverable message when browser storage is unusable', () => {
    const result = toUserFacingError(
      new StorageError('Browser storage is blocked'),
      'load',
      undefined,
      quietLogger,
    );
    expect(result).toMatchObject({ kind: 'storage', retryable: true });
    expect(result.message).toMatch(/allow site data|free up space/i);
  });

  describe('an unexpected error', () => {
    it('shows a safe message and never leaks the technical detail', () => {
      const logger = { error: vi.fn() };
      const bug = new TypeError("Cannot read properties of undefined (reading 'id')");

      const result = toUserFacingError(bug, 'update', undefined, logger);

      expect(result.kind).toBe('unexpected');
      expect(result.title + result.message).not.toContain('undefined');
      expect(result.title + result.message).not.toContain('TypeError');
    });

    it('logs the technical details for developers', () => {
      const logger = { error: vi.fn() };
      const bug = new Error('boom');

      toUserFacingError(bug, 'delete', undefined, logger);

      expect(logger.error).toHaveBeenCalledWith(
        '[tasks] Unexpected error',
        expect.objectContaining({ operation: 'delete', error: bug }),
      );
    });

    it('does not log errors the app expects', () => {
      const logger = { error: vi.fn() };
      toUserFacingError(new RepositoryError('x'), 'load', undefined, logger);
      toUserFacingError(new TaskLimitError(5), 'create', undefined, logger);
      expect(logger.error).not.toHaveBeenCalled();
    });
  });

  it('has a message for a task that is still being saved', () => {
    expect(busyError()).toMatchObject({ kind: 'busy', retryable: false });
  });
});

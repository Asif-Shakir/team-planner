import {
  AppError,
  PermissionError,
  RepositoryError,
  StorageError,
  TaskLimitError,
  TaskNotFoundError,
  ValidationError,
} from './errors';

describe('domain errors', () => {
  const errors = [
    new ValidationError({ title: 'Enter a task title.' }),
    new PermissionError('delete', 'member'),
    new TaskLimitError(5),
    new TaskNotFoundError('task-9'),
    new RepositoryError('Request failed'),
    new StorageError('Storage unavailable'),
  ];

  it.each(errors.map((error) => [error.name, error] as const))(
    '%s can be told apart from an unexpected bug',
    (_name, error) => {
      expect(error).toBeInstanceOf(AppError);
      expect(error).toBeInstanceOf(Error);
    },
  );

  it('carries the original failure as the cause', () => {
    const cause = new Error('disk full');
    expect(new StorageError('Could not save', { cause }).cause).toBe(cause);
  });

  it('lets the UI tell the types apart with instanceof', () => {
    expect(new TaskLimitError(5)).not.toBeInstanceOf(PermissionError);
    expect(new RepositoryError('x')).not.toBeInstanceOf(StorageError);
  });
});

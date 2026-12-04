import { TaskLimitError } from './errors';
import { TASK_LIMIT, assertCanAddTask, isAtLimit } from './task-limit';

describe('task limit', () => {
  it('is five tasks per workspace', () => {
    expect(TASK_LIMIT).toBe(5);
  });

  it.each([0, 1, 4])('allows adding a task when the workspace holds %i', (count) => {
    expect(isAtLimit(count)).toBe(false);
    expect(() => assertCanAddTask(count)).not.toThrow();
  });

  it.each([5, 6])('blocks adding a task when the workspace holds %i', (count) => {
    expect(isAtLimit(count)).toBe(true);
    expect(() => assertCanAddTask(count)).toThrow(TaskLimitError);
  });

  it('tells the caller what the limit is', () => {
    try {
      assertCanAddTask(5);
      expect.unreachable('should have thrown');
    } catch (error) {
      expect((error as TaskLimitError).limit).toBe(5);
    }
  });
});

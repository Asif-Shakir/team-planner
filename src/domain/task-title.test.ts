import { ValidationError } from './errors';
import {
  assertTitleAvailable,
  duplicateTitleMessage,
  isTitleTaken,
  normalizeTitle,
} from './task-title';

const tasks = [
  { id: 'a', title: 'Write report' },
  { id: 'b', title: 'Book flights' },
];

describe('normalizeTitle', () => {
  it('ignores capital letters, outer spaces and repeated spaces', () => {
    expect(normalizeTitle('  Write   REPORT ')).toBe('write report');
  });

  it('treats a tab or line break between words as a space', () => {
    expect(normalizeTitle('Write\t\nreport')).toBe('write report');
  });
});

describe('isTitleTaken', () => {
  it('finds an identical title', () => {
    expect(isTitleTaken(tasks, 'Write report')).toBe(true);
  });

  it('finds a title that only differs in case or spacing', () => {
    expect(isTitleTaken(tasks, ' write   REPORT ')).toBe(true);
  });

  it('is false for a different title, including one that only contains another', () => {
    expect(isTitleTaken(tasks, 'Write report v2')).toBe(false);
    expect(isTitleTaken(tasks, 'Write')).toBe(false);
  });

  it('is false when there are no tasks', () => {
    expect(isTitleTaken([], 'Write report')).toBe(false);
  });

  it('ignores the task being edited, so it can keep its own title', () => {
    expect(isTitleTaken(tasks, 'Write report', 'a')).toBe(false);
  });

  it('still finds a clash with a different task while ignoring the edited one', () => {
    expect(isTitleTaken(tasks, 'Book flights', 'a')).toBe(true);
  });
});

describe('assertTitleAvailable', () => {
  it('does nothing when the title is free', () => {
    expect(() => assertTitleAvailable('personal', tasks, 'Pay rent')).not.toThrow();
  });

  it('throws a ValidationError on the title field, naming the workspace', () => {
    try {
      assertTitleAvailable('team', tasks, 'write report');
      expect.unreachable('should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).fieldErrors).toEqual({
        title: 'Team already has a task with this title. Use a different title.',
      });
    }
  });
});

describe('duplicateTitleMessage', () => {
  it('names the workspace', () => {
    expect(duplicateTitleMessage('personal')).toBe(
      'Personal already has a task with this title. Use a different title.',
    );
  });
});

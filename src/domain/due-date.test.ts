import { ValidationError } from './errors';
import {
  assertDueDateNotPast,
  isDueToday,
  isOverdue,
  isPastDate,
  isValidDateKey,
  PAST_DUE_DATE_MESSAGE,
  toDateKey,
} from './due-date';

describe('isValidDateKey', () => {
  it.each(['2026-12-12', '2028-02-29', '2026-01-01'])('accepts %s', (value) => {
    expect(isValidDateKey(value)).toBe(true);
  });

  it.each([
    ['a date that does not exist', '2026-02-30'],
    ['29 February in a non-leap year', '2027-02-29'],
    ['month 13', '2026-13-01'],
    ['a different format', '12/12/2026'],
    ['a date with a time', '2026-12-12T10:00:00Z'],
    ['an empty string', ''],
  ])('rejects %s', (_label, value) => {
    expect(isValidDateKey(value)).toBe(false);
  });
});

describe('toDateKey', () => {
  it('formats a date in the local timezone with zero padding', () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(toDateKey(new Date(2026, 11, 4))).toBe('2026-12-04');
  });
});

describe('isOverdue', () => {
  const today = '2026-12-04';

  it('is overdue when the date has passed and the task is not done', () => {
    expect(isOverdue({ dueDate: '2026-12-03', status: 'todo' }, today)).toBe(true);
    expect(isOverdue({ dueDate: '2026-12-03', status: 'doing' }, today)).toBe(true);
  });

  it('is not overdue on the due date itself', () => {
    expect(isOverdue({ dueDate: today, status: 'todo' }, today)).toBe(false);
  });

  it('is not overdue in the future', () => {
    expect(isOverdue({ dueDate: '2026-12-05', status: 'todo' }, today)).toBe(false);
  });

  it('is never overdue once the task is done', () => {
    expect(isOverdue({ dueDate: '2020-01-01', status: 'done' }, today)).toBe(false);
  });
});

describe('isDueToday', () => {
  it('matches only the same calendar date', () => {
    expect(isDueToday({ dueDate: '2026-12-04' }, '2026-12-04')).toBe(true);
    expect(isDueToday({ dueDate: '2026-12-05' }, '2026-12-04')).toBe(false);
  });
});

describe('isPastDate', () => {
  it('is true only for days before today', () => {
    expect(isPastDate('2026-12-04', '2026-12-05')).toBe(true);
    expect(isPastDate('2026-12-05', '2026-12-05')).toBe(false);
    expect(isPastDate('2026-12-06', '2026-12-05')).toBe(false);
  });

  it('compares across months and years', () => {
    expect(isPastDate('2026-11-30', '2026-12-01')).toBe(true);
    expect(isPastDate('2025-12-31', '2026-01-01')).toBe(true);
    expect(isPastDate('2027-01-01', '2026-12-31')).toBe(false);
  });
});

describe('assertDueDateNotPast', () => {
  it('accepts today and later', () => {
    expect(() => assertDueDateNotPast('2026-12-05', '2026-12-05')).not.toThrow();
    expect(() => assertDueDateNotPast('2027-01-01', '2026-12-05')).not.toThrow();
  });

  it('throws a ValidationError on the due date field for an earlier day', () => {
    try {
      assertDueDateNotPast('2026-12-04', '2026-12-05');
      expect.unreachable('should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).fieldErrors).toEqual({ dueDate: PAST_DUE_DATE_MESSAGE });
    }
  });
});

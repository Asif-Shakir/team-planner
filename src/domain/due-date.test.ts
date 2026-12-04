import { isDueToday, isOverdue, isValidDateKey, toDateKey } from './due-date';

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

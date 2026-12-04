import { formatDateKey } from './format-due-date';

describe('formatDateKey', () => {
  it('writes a date in the current year as month and day', () => {
    expect(formatDateKey('2026-12-09', '2026-12-05')).toBe('Dec 9');
    expect(formatDateKey('2026-01-31', '2026-12-05')).toBe('Jan 31');
  });

  it('adds the year when the date is in another year', () => {
    expect(formatDateKey('2027-01-02', '2026-12-05')).toBe('Jan 2, 2027');
    expect(formatDateKey('2025-12-31', '2026-01-01')).toBe('Dec 31, 2025');
  });

  it('never shifts the day, whatever the timezone', () => {
    // A date parsed as local time and printed in UTC would show the 14th here.
    expect(formatDateKey('2026-03-15', '2026-03-15')).toBe('Mar 15');
    expect(formatDateKey('2026-03-01', '2026-03-15')).toBe('Mar 1');
  });
});

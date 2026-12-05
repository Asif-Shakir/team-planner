import {
  addDays,
  addMonths,
  daysInMonth,
  formatLong,
  formatMonth,
  formatShort,
  monthGrid,
  parseDateKey,
  todayKey,
  toKey,
  weekday,
} from './calendar';

describe('parseDateKey', () => {
  it('reads a valid date', () => {
    expect(parseDateKey('2026-12-05')).toEqual({ year: 2026, month: 12, day: 5 });
  });

  it.each(['', '2026-12-5', '12/05/2026', '2026-02-30', '2026-13-01', 'abc'])(
    'rejects %j',
    (value) => {
      expect(parseDateKey(value)).toBeNull();
    },
  );

  it('accepts 29 February only in a leap year', () => {
    expect(parseDateKey('2028-02-29')).not.toBeNull();
    expect(parseDateKey('2027-02-29')).toBeNull();
  });
});

describe('toKey', () => {
  it('pads to YYYY-MM-DD', () => {
    expect(toKey({ year: 2026, month: 3, day: 7 })).toBe('2026-03-07');
  });
});

describe('addDays', () => {
  it('moves across a month and a year', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('knows leap years', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
  });

  it('moves by weeks', () => {
    expect(addDays('2026-12-05', 7)).toBe('2026-12-12');
    expect(addDays('2026-12-05', -7)).toBe('2026-11-28');
  });
});

describe('addMonths', () => {
  it('keeps the day when the new month has it', () => {
    expect(addMonths('2026-12-05', 1)).toBe('2027-01-05');
    expect(addMonths('2026-01-05', -1)).toBe('2025-12-05');
  });

  it('uses the last day when the new month is shorter', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
  });

  it('moves by a year', () => {
    expect(addMonths('2026-12-05', 12)).toBe('2027-12-05');
    expect(addMonths('2028-02-29', -12)).toBe('2027-02-28');
  });
});

describe('weekday and daysInMonth', () => {
  it('gives 0 for Sunday', () => {
    expect(weekday('2026-12-06')).toBe(0);
    expect(weekday('2026-12-05')).toBe(6);
  });

  it('knows month lengths', () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 12)).toBe(31);
  });
});

describe('monthGrid', () => {
  const weeks = monthGrid(2026, 12); // 1 December 2026 is a Tuesday

  it('always has six weeks of seven days', () => {
    expect(weeks).toHaveLength(6);
    for (const week of weeks) expect(week).toHaveLength(7);
  });

  it('starts on the Sunday on or before the 1st, filling with the last days of November', () => {
    expect(weeks[0][0]).toEqual({ key: '2026-11-29', day: 29, inMonth: false });
    expect(weeks[0][2]).toEqual({ key: '2026-12-01', day: 1, inMonth: true });
  });

  it('marks exactly the days of the month as in the month', () => {
    const inMonth = weeks.flat().filter((day) => day.inMonth);
    expect(inMonth).toHaveLength(31);
    expect(inMonth[0].key).toBe('2026-12-01');
    expect(inMonth.at(-1)?.key).toBe('2026-12-31');
  });

  it('has no gaps or repeats', () => {
    const keys = weeks.flat().map((day) => day.key);
    expect(new Set(keys).size).toBe(42);
    expect(keys).toEqual([...keys].sort());
  });

  it('works when the month starts on a Sunday', () => {
    expect(monthGrid(2026, 2)[0][0]).toEqual({ key: '2026-02-01', day: 1, inMonth: true });
  });
});

describe('formatting', () => {
  it('formats for the field, for screen readers and for the heading', () => {
    expect(formatShort('2026-12-05')).toBe('Dec 5, 2026');
    expect(formatLong('2026-12-05')).toBe('Saturday, December 5, 2026');
    expect(formatMonth('2026-12-05')).toBe('December 2026');
  });
});

describe('todayKey', () => {
  afterEach(() => vi.useRealTimers());

  it('is the date on the user’s own clock, not UTC', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 5, 23, 59));
    expect(todayKey()).toBe('2026-12-05');
  });
});

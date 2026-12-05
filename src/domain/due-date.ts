import { ValidationError } from './errors';
import type { Task } from './task';

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Due dates are calendar dates (`YYYY-MM-DD`), not moments in time. Keeping them as plain
 * strings avoids the timezone bug where "Dec 12" turns into "Dec 11" for some users.
 * Because the format sorts alphabetically, two dates compare correctly with `<` and `>`.
 */
export function isValidDateKey(value: string): boolean {
  const match = DATE_KEY_PATTERN.exec(value);
  if (!match) return false;

  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  // Rejects dates that roll over, such as 2026-02-30.
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/** Today's date in the user's own timezone, as `YYYY-MM-DD`. */
export function toDateKey(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const PAST_DUE_DATE_MESSAGE = 'Choose today or a later date.';

/**
 * A due date may not be a day that has already gone. Pass `today` from the user's own clock.
 * Dates are `YYYY-MM-DD`, so comparing the strings compares the days.
 */
export function isPastDate(dueDate: string, today: string): boolean {
  return dueDate < today;
}

/** Throws a ValidationError on the due date field when it is before today. */
export function assertDueDateNotPast(dueDate: string, today: string): void {
  if (isPastDate(dueDate, today)) {
    throw new ValidationError({ dueDate: PAST_DUE_DATE_MESSAGE });
  }
}

/** A finished task is never overdue, however old its due date is. */
export function isOverdue(task: Pick<Task, 'dueDate' | 'status'>, today: string): boolean {
  return task.status !== 'done' && task.dueDate < today;
}

export function isDueToday(task: Pick<Task, 'dueDate'>, today: string): boolean {
  return task.dueDate === today;
}

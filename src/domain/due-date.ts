import { ValidationError } from './errors';
import type { Task } from './task';

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidDateKey(value: string): boolean {
  const match = DATE_KEY_PATTERN.exec(value);
  if (!match) return false;

  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

export function toDateKey(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const PAST_DUE_DATE_MESSAGE = 'Choose today or a later date.';

export function isPastDate(dueDate: string, today: string): boolean {
  return dueDate < today;
}

export function assertDueDateNotPast(dueDate: string, today: string): void {
  if (isPastDate(dueDate, today)) {
    throw new ValidationError({ dueDate: PAST_DUE_DATE_MESSAGE });
  }
}

export function isOverdue(task: Pick<Task, 'dueDate' | 'status'>, today: string): boolean {
  return task.status !== 'done' && task.dueDate < today;
}

export function isDueToday(task: Pick<Task, 'dueDate'>, today: string): boolean {
  return task.dueDate === today;
}

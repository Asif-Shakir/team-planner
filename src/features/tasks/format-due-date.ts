/**
 * "2026-12-09" as "Dec 9", or "Dec 9, 2027" when it is not in the current year.
 * The date is read as a plain calendar date (UTC on both sides), so it never shifts by a
 * day depending on the viewer's timezone.
 */
export function formatDateKey(dateKey: string, today: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const sameYear = dateKey.slice(0, 4) === today.slice(0, 4);

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: sameYear ? undefined : 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

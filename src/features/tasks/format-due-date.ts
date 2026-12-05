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

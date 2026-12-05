import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatLong, formatMonth } from '@/components/ui/calendar';

/**
 * Chooses a date the way a person does: opens the "Due date" calendar, goes to the right month
 * with the arrows, and presses the day. `key` is `YYYY-MM-DD`.
 */
export async function pickDate(key: string, scope: HTMLElement | undefined = undefined) {
  const field = scope ? within(scope) : screen;
  await userEvent.click(field.getByLabelText(/^Due date/));
  const calendar = await screen.findByRole('dialog', { name: 'Choose due date' });

  for (let guard = 0; guard < 24; guard++) {
    if (within(calendar).queryByText(formatMonth(key))) break;
    const shown = within(calendar).getByRole('heading').textContent ?? '';
    const earlier = new Date(`${key}T00:00:00Z`) < new Date(`1 ${shown} UTC`);
    await userEvent.click(
      within(calendar).getByRole('button', { name: earlier ? 'Previous month' : 'Next month' }),
    );
  }
  await userEvent.click(within(calendar).getByRole('button', { name: formatLong(key) }));
}

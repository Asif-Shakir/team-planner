import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DateField } from './DateField';

beforeEach(() => {
  // Only the date is fixed, so timers and promises behave normally.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 5, 12));
});
afterEach(() => {
  vi.useRealTimers();
});

function Harness({
  initial = '',
  onChange,
  onBlur,
  ...rest
}: {
  initial?: string;
  min?: string;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  helper?: string;
}) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <DateField
        label="Due date"
        value={value}
        onChange={(next) => {
          setValue(next);
          onChange?.(next);
        }}
        onBlur={onBlur}
        {...rest}
      />
      <button type="button">Elsewhere</button>
    </>
  );
}

const trigger = () => screen.getByLabelText(/^Due date/);
const calendar = () => screen.getByRole('dialog', { name: 'Choose due date' });
const day = (name: string) => within(calendar()).getByRole('button', { name });

describe('DateField', () => {
  describe('the field', () => {
    it('shows a hint when no date is chosen', () => {
      render(<Harness />);
      expect(trigger()).toHaveTextContent('Select a date');
    });

    it('shows the chosen date in words', () => {
      render(<Harness initial="2026-12-11" />);
      expect(trigger()).toHaveTextContent('Dec 11, 2026');
    });

    it('is a button that announces it opens a dialog, closed to begin with', () => {
      render(<Harness />);
      expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
      expect(trigger()).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('shows required, error and their link to the field', () => {
      render(<Harness required error="Choose a due date." />);
      expect(trigger()).toHaveAttribute('aria-required', 'true');
      expect(trigger()).toBeInvalid();
      expect(trigger()).toHaveAccessibleDescription('Choose a due date.');
    });

    it('does not open when disabled', async () => {
      render(<Harness disabled />);
      await userEvent.click(trigger());
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  describe('the calendar', () => {
    it('opens on the month of the chosen date, with that day selected', async () => {
      render(<Harness initial="2027-03-14" />);
      await userEvent.click(trigger());

      expect(trigger()).toHaveAttribute('aria-expanded', 'true');
      expect(within(calendar()).getByRole('heading')).toHaveTextContent('March 2027');
      expect(day('Sunday, March 14, 2027').closest('[role=gridcell]')).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('opens on this month when nothing is chosen, and marks today', async () => {
      render(<Harness />);
      await userEvent.click(trigger());

      expect(within(calendar()).getByRole('heading')).toHaveTextContent('December 2026');
      expect(day('Saturday, December 5, 2026')).toHaveAttribute('aria-current', 'date');
    });

    it('starts the week on Sunday and shows six weeks', async () => {
      render(<Harness />);
      await userEvent.click(trigger());

      const headers = within(calendar()).getAllByRole('columnheader');
      expect(headers.map((header) => header.textContent)).toEqual([
        'Su',
        'Mo',
        'Tu',
        'We',
        'Th',
        'Fr',
        'Sa',
      ]);
      expect(within(calendar()).getAllByRole('row')).toHaveLength(7); // header + 6 weeks
    });

    it('puts the cursor on the chosen day', async () => {
      render(<Harness initial="2026-12-11" />);
      await userEvent.click(trigger());
      expect(day('Friday, December 11, 2026')).toHaveFocus();
    });

    it('moves between months with the arrows', async () => {
      render(<Harness initial="2026-12-11" />);
      await userEvent.click(trigger());

      await userEvent.click(within(calendar()).getByRole('button', { name: 'Next month' }));
      expect(within(calendar()).getByRole('heading')).toHaveTextContent('January 2027');

      await userEvent.click(within(calendar()).getByRole('button', { name: 'Previous month' }));
      await userEvent.click(within(calendar()).getByRole('button', { name: 'Previous month' }));
      expect(within(calendar()).getByRole('heading')).toHaveTextContent('November 2026');
    });

    it('fills the field, closes, and returns focus to the field when a day is picked', async () => {
      const onChange = vi.fn();
      render(<Harness initial="2026-12-05" onChange={onChange} />);
      await userEvent.click(trigger());

      await userEvent.click(day('Monday, December 21, 2026'));

      expect(onChange).toHaveBeenCalledWith('2026-12-21');
      expect(trigger()).toHaveTextContent('Dec 21, 2026');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(trigger()).toHaveFocus();
    });

    it('can pick a day shown from the neighbouring month', async () => {
      const onChange = vi.fn();
      render(<Harness initial="2026-12-05" onChange={onChange} />);
      await userEvent.click(trigger());

      await userEvent.click(day('Sunday, November 29, 2026'));

      expect(onChange).toHaveBeenCalledWith('2026-11-29');
    });

    it('has a Today button that picks today’s date', async () => {
      const onChange = vi.fn();
      render(<Harness initial="2027-06-01" onChange={onChange} />);
      await userEvent.click(trigger());

      await userEvent.click(within(calendar()).getByRole('button', { name: 'Today' }));

      expect(onChange).toHaveBeenCalledWith('2026-12-05');
    });

    it('closes when the field is pressed again', async () => {
      render(<Harness />);
      await userEvent.click(trigger());
      await userEvent.click(trigger());
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('closes without changing anything when the page outside is pressed', async () => {
      const onChange = vi.fn();
      render(<Harness initial="2026-12-11" onChange={onChange} />);
      await userEvent.click(trigger());

      await userEvent.click(screen.getByRole('button', { name: 'Elsewhere' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('closes when Tab leaves it', async () => {
      render(<Harness initial="2026-12-11" />);
      await userEvent.click(trigger());

      // Previous month, grid (one stop), Today, then out.
      await userEvent.tab();
      await userEvent.tab();
      await userEvent.tab();
      await userEvent.tab();
      await userEvent.tab();

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  describe('keyboard', () => {
    async function openAt(initial: string) {
      render(<Harness initial={initial} />);
      await userEvent.click(trigger());
    }

    it('moves a day with Left and Right', async () => {
      await openAt('2026-12-11');
      await userEvent.keyboard('{ArrowRight}');
      expect(day('Saturday, December 12, 2026')).toHaveFocus();
      await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
      expect(day('Thursday, December 10, 2026')).toHaveFocus();
    });

    it('moves a week with Up and Down', async () => {
      await openAt('2026-12-11');
      await userEvent.keyboard('{ArrowDown}');
      expect(day('Friday, December 18, 2026')).toHaveFocus();
      await userEvent.keyboard('{ArrowUp}{ArrowUp}');
      expect(day('Friday, December 4, 2026')).toHaveFocus();
    });

    it('crosses into the next month and shows it', async () => {
      await openAt('2026-12-30');
      await userEvent.keyboard('{ArrowRight}{ArrowRight}');
      expect(within(calendar()).getByRole('heading')).toHaveTextContent('January 2027');
      expect(day('Friday, January 1, 2027')).toHaveFocus();
    });

    it('goes to the start and end of the week with Home and End', async () => {
      await openAt('2026-12-11');
      await userEvent.keyboard('{Home}');
      expect(day('Sunday, December 6, 2026')).toHaveFocus();
      await userEvent.keyboard('{End}');
      expect(day('Saturday, December 12, 2026')).toHaveFocus();
    });

    it('changes the month with Page Up and Page Down, and the year with Shift', async () => {
      await openAt('2026-12-11');
      await userEvent.keyboard('{PageDown}');
      expect(day('Monday, January 11, 2027')).toHaveFocus();
      await userEvent.keyboard('{PageUp}{PageUp}');
      expect(day('Wednesday, November 11, 2026')).toHaveFocus();
      await userEvent.keyboard('{Shift>}{PageDown}{/Shift}');
      expect(day('Thursday, November 11, 2027')).toHaveFocus();
    });

    it('picks the focused day with Enter', async () => {
      const onChange = vi.fn();
      render(<Harness initial="2026-12-11" onChange={onChange} />);
      await userEvent.click(trigger());

      await userEvent.keyboard('{ArrowRight}{Enter}');

      expect(onChange).toHaveBeenCalledWith('2026-12-12');
      expect(trigger()).toHaveFocus();
    });

    it('picks the focused day with Space', async () => {
      const onChange = vi.fn();
      render(<Harness initial="2026-12-11" onChange={onChange} />);
      await userEvent.click(trigger());

      await userEvent.keyboard('{ArrowDown} ');

      expect(onChange).toHaveBeenCalledWith('2026-12-18');
    });

    it('closes on Escape, keeps the date, returns focus, and does not reach the parent', async () => {
      const onParentKey = vi.fn();
      const onChange = vi.fn();
      render(
        <div onKeyDown={onParentKey}>
          <Harness initial="2026-12-11" onChange={onChange} />
        </div>,
      );
      await userEvent.click(trigger());
      onParentKey.mockClear();

      await userEvent.keyboard('{ArrowRight}{Escape}');

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(trigger()).toHaveFocus();
      expect(trigger()).toHaveTextContent('Dec 11, 2026');
      expect(onChange).not.toHaveBeenCalled();
      expect(onParentKey).toHaveBeenCalledTimes(1); // the arrow key; Escape was stopped
    });

    it('has exactly one day in the Tab order', async () => {
      await openAt('2026-12-11');
      const reachable = within(calendar())
        .getAllByRole('button')
        .filter((button) => button.dataset.date && button.tabIndex === 0);
      expect(reachable).toHaveLength(1);
    });
  });

  describe('blur', () => {
    it('reports leaving the field, but not moving into the calendar', async () => {
      const onBlur = vi.fn();
      render(<Harness initial="2026-12-11" onBlur={onBlur} />);

      await userEvent.click(trigger());
      expect(onBlur).not.toHaveBeenCalled();

      await userEvent.click(screen.getByRole('button', { name: 'Elsewhere' }));
      expect(onBlur).toHaveBeenCalled();
    });
  });

  describe('earliest allowed day (min)', () => {
    it('disables the days before it and leaves it and later days available', async () => {
      render(<Harness initial="2026-12-11" min="2026-12-05" />);
      await userEvent.click(trigger());

      expect(day('Friday, December 4, 2026')).toBeDisabled();
      expect(day('Sunday, November 29, 2026')).toBeDisabled();
      expect(day('Saturday, December 5, 2026')).toBeEnabled();
      expect(day('Sunday, December 6, 2026')).toBeEnabled();
    });

    it('does nothing when a disabled day is pressed', async () => {
      const onChange = vi.fn();
      render(<Harness initial="2026-12-11" min="2026-12-05" onChange={onChange} />);
      await userEvent.click(trigger());

      await userEvent.click(day('Wednesday, December 2, 2026'));

      expect(onChange).not.toHaveBeenCalled();
      expect(calendar()).toBeInTheDocument();
    });

    it('cannot go to an earlier month', async () => {
      render(<Harness initial="2026-12-11" min="2026-12-05" />);
      await userEvent.click(trigger());

      expect(within(calendar()).getByRole('button', { name: 'Previous month' })).toBeDisabled();
      expect(within(calendar()).getByRole('button', { name: 'Next month' })).toBeEnabled();
    });

    it('can go back as far as the month of the earliest day, but no further', async () => {
      render(<Harness initial="2027-02-10" min="2026-12-05" />);
      await userEvent.click(trigger());

      await userEvent.click(within(calendar()).getByRole('button', { name: 'Previous month' }));
      await userEvent.click(within(calendar()).getByRole('button', { name: 'Previous month' }));

      expect(within(calendar()).getByRole('heading')).toHaveTextContent('December 2026');
      expect(within(calendar()).getByRole('button', { name: 'Previous month' })).toBeDisabled();
    });

    it('stops the keyboard at the earliest day', async () => {
      render(<Harness initial="2026-12-07" min="2026-12-05" />);
      await userEvent.click(trigger());

      await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}');
      expect(day('Saturday, December 5, 2026')).toHaveFocus();

      await userEvent.keyboard('{PageUp}');
      expect(day('Saturday, December 5, 2026')).toHaveFocus();

      await userEvent.keyboard('{ArrowUp}');
      expect(day('Saturday, December 5, 2026')).toHaveFocus();
    });

    it('opens on the earliest day when the chosen date is already before it', async () => {
      render(<Harness initial="2026-10-20" min="2026-12-05" />);
      await userEvent.click(trigger());

      expect(trigger()).toHaveTextContent('Oct 20, 2026'); // still shown, not silently changed
      expect(within(calendar()).getByRole('heading')).toHaveTextContent('December 2026');
      expect(day('Saturday, December 5, 2026')).toHaveFocus();
    });

    it('allows every day when there is no min', async () => {
      render(<Harness initial="2026-12-11" />);
      await userEvent.click(trigger());
      expect(day('Sunday, November 29, 2026')).toBeEnabled();
    });
  });
});

import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SegmentedControl, type SegmentedKind } from './SegmentedControl';

const roles = [
  { value: 'owner', label: 'Owner' },
  { value: 'member', label: 'Member' },
  { value: 'guest', label: 'Guest' },
] as const;

function Harness({
  initial = 'owner',
  kind,
  onChange,
}: {
  initial?: string;
  kind?: SegmentedKind;
  onChange?: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <SegmentedControl
      label="Viewing as role"
      kind={kind}
      items={roles}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

describe('SegmentedControl', () => {
  describe('as a radio group', () => {
    it('is a named group of radios with the current one checked', () => {
      render(<Harness initial="member" />);

      expect(screen.getByRole('radiogroup', { name: 'Viewing as role' })).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: 'Member' })).toBeChecked();
      expect(screen.getByRole('radio', { name: 'Owner' })).not.toBeChecked();
    });

    it('selects an option on click', async () => {
      const onChange = vi.fn();
      render(<Harness onChange={onChange} />);

      await userEvent.click(screen.getByRole('radio', { name: 'Guest' }));

      expect(onChange).toHaveBeenCalledWith('guest');
      expect(screen.getByRole('radio', { name: 'Guest' })).toBeChecked();
    });

    it('has a single tab stop, on the selected option', () => {
      render(<Harness initial="member" />);

      expect(screen.getByRole('radio', { name: 'Member' })).toHaveAttribute('tabindex', '0');
      expect(screen.getByRole('radio', { name: 'Owner' })).toHaveAttribute('tabindex', '-1');
      expect(screen.getByRole('radio', { name: 'Guest' })).toHaveAttribute('tabindex', '-1');
    });

    it('moves with the arrow keys and wraps round the ends', async () => {
      render(<Harness />);
      await userEvent.tab();
      expect(screen.getByRole('radio', { name: 'Owner' })).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}');
      expect(screen.getByRole('radio', { name: 'Member' })).toBeChecked();
      expect(screen.getByRole('radio', { name: 'Member' })).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}{ArrowRight}');
      expect(screen.getByRole('radio', { name: 'Owner' })).toBeChecked();

      await userEvent.keyboard('{ArrowLeft}');
      expect(screen.getByRole('radio', { name: 'Guest' })).toBeChecked();
    });

    it('jumps to the first and last option with Home and End', async () => {
      render(<Harness initial="member" />);
      await userEvent.tab();

      await userEvent.keyboard('{End}');
      expect(screen.getByRole('radio', { name: 'Guest' })).toBeChecked();

      await userEvent.keyboard('{Home}');
      expect(screen.getByRole('radio', { name: 'Owner' })).toBeChecked();
    });

    it('ignores keys that mean nothing here', async () => {
      const onChange = vi.fn();
      render(<Harness onChange={onChange} />);
      await userEvent.tab();

      await userEvent.keyboard('a[Escape]');

      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('as tabs', () => {
    it('uses tab roles with aria-selected', () => {
      render(<Harness kind="tab" initial="guest" />);

      expect(screen.getByRole('tablist', { name: 'Viewing as role' })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'Guest' })).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByRole('tab', { name: 'Owner' })).toHaveAttribute('aria-selected', 'false');
    });
  });

  it('shows a count after the label', () => {
    render(
      <SegmentedControl
        label="Filter by status"
        kind="tab"
        value="all"
        onChange={() => {}}
        items={[
          { value: 'all', label: 'All', count: 5 },
          { value: 'todo', label: 'To do', count: 2 },
        ]}
      />,
    );

    expect(screen.getByRole('tab', { name: 'All 5' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'To do 2' })).toBeInTheDocument();
  });
});

import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IconButton } from './IconButton';
import { Tooltip } from './Tooltip';

describe('IconButton', () => {
  it('is named by its label, since an icon alone has no name', () => {
    render(<IconButton label="Edit task" icon={<svg />} />);
    expect(screen.getByRole('button', { name: 'Edit task' })).toBeInTheDocument();
  });

  it('calls onClick and is a plain button', async () => {
    const onClick = vi.fn();
    render(<IconButton label="Edit task" icon={<svg />} onClick={onClick} />);
    const button = screen.getByRole('button', { name: 'Edit task' });

    await userEvent.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute('type', 'button');
  });

  it('does nothing when disabled', async () => {
    const onClick = vi.fn();
    render(<IconButton label="Delete task" icon={<svg />} disabled onClick={onClick} />);

    await userEvent.click(screen.getByRole('button', { name: 'Delete task' }));

    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('Tooltip', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  function setup() {
    render(
      <Tooltip label="Edit task">
        <button type="button">Trigger</button>
      </Tooltip>,
    );
    return screen.getByRole('button', { name: 'Trigger' });
  }

  it('is not shown until the pointer has rested for 400 ms', () => {
    const trigger = setup();

    fireEvent.mouseEnter(trigger.parentElement!);
    act(() => vi.advanceTimersByTime(399));
    expect(screen.queryByText('Edit task')).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText('Edit task')).toBeInTheDocument();
  });

  it('never appears if the pointer leaves before the delay', () => {
    const trigger = setup();

    fireEvent.mouseEnter(trigger.parentElement!);
    act(() => vi.advanceTimersByTime(200));
    fireEvent.mouseLeave(trigger.parentElement!);
    act(() => vi.advanceTimersByTime(1000));

    expect(screen.queryByText('Edit task')).not.toBeInTheDocument();
  });

  it('shows straight away on keyboard focus and hides on blur', () => {
    const trigger = setup();

    act(() => trigger.focus());
    expect(screen.getByText('Edit task')).toBeInTheDocument();

    act(() => trigger.blur());
    expect(screen.queryByText('Edit task')).not.toBeInTheDocument();
  });

  it('closes on Esc', () => {
    const trigger = setup();
    act(() => trigger.focus());

    fireEvent.keyDown(trigger, { key: 'Escape' });

    expect(screen.queryByText('Edit task')).not.toBeInTheDocument();
  });

  it('is hidden from screen readers, because the control already has a name', () => {
    const trigger = setup();
    act(() => trigger.focus());
    expect(screen.getByText('Edit task')).toHaveAttribute('aria-hidden', 'true');
  });

  it('IconButton shows its label as a tooltip, and can opt out', () => {
    const { rerender } = render(<IconButton label="Delete task" icon={<svg />} />);
    act(() => screen.getByRole('button', { name: 'Delete task' }).focus());
    expect(screen.getByText('Delete task', { selector: 'span' })).toBeInTheDocument();

    rerender(<IconButton label="Delete task" icon={<svg />} tooltip={false} />);
    expect(screen.queryByText('Delete task', { selector: 'span' })).not.toBeInTheDocument();
  });
});

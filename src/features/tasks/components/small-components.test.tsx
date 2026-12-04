import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildTask } from '@/test/fixtures';
import { CapacityMeter } from './CapacityMeter';
import { RolePanel } from './RolePanel';
import { countByFilter, StatusFilter } from './StatusFilter';

describe('CapacityMeter', () => {
  it('says how many of the five slots are used', () => {
    render(<CapacityMeter count={4} />);

    expect(screen.getByRole('group', { name: '4 of 5 tasks used' })).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.queryByText('Limit reached')).not.toBeInTheDocument();
  });

  it('says Limit reached and offers Upgrade when full', async () => {
    const onUpgrade = vi.fn();
    render(<CapacityMeter count={5} onUpgrade={onUpgrade} />);

    expect(screen.getByText('Limit reached')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Upgrade' }));
    expect(onUpgrade).toHaveBeenCalled();
  });

  it('leaves out the Upgrade button when there is nothing to open', () => {
    render(<CapacityMeter count={5} />);
    expect(screen.queryByRole('button', { name: 'Upgrade' })).not.toBeInTheDocument();
  });
});

describe('RolePanel', () => {
  it('offers the three roles and marks the current one', () => {
    render(<RolePanel role="member" onChange={() => {}} />);

    const group = screen.getByRole('radiogroup', { name: 'Viewing as role' });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Member' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Owner' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Guest' })).not.toBeChecked();
  });

  it('explains what the current role can do', () => {
    const { rerender } = render(<RolePanel role="owner" onChange={() => {}} />);
    expect(
      screen.getByText('Full access. You can create, edit, complete and delete tasks.'),
    ).toBeInTheDocument();

    rerender(<RolePanel role="guest" onChange={() => {}} />);
    expect(
      screen.getByText('View only. You can see tasks but not change them.'),
    ).toBeInTheDocument();
  });

  it('reports the role that was chosen', async () => {
    const onChange = vi.fn();
    render(<RolePanel role="owner" onChange={onChange} />);

    await userEvent.click(screen.getByRole('radio', { name: 'Guest' }));

    expect(onChange).toHaveBeenCalledWith('guest');
  });
});

describe('StatusFilter', () => {
  const tasks = [
    buildTask({ id: '1', status: 'todo' }),
    buildTask({ id: '2', status: 'todo' }),
    buildTask({ id: '3', status: 'doing' }),
    buildTask({ id: '4', status: 'done' }),
  ];

  it('counts tasks by status', () => {
    expect(countByFilter(tasks)).toEqual({ all: 4, todo: 2, doing: 1, done: 1 });
  });

  it('shows each filter with its count and marks the chosen one', () => {
    render(<StatusFilter value="doing" onChange={() => {}} counts={countByFilter(tasks)} />);

    expect(screen.getByRole('tablist', { name: 'Filter by status' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'All 4' })).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('tab', { name: 'To do 2' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Doing 1' })).toHaveAttribute('aria-selected', 'true');
  });

  it('shows no counts until they are known', () => {
    render(<StatusFilter value="all" onChange={() => {}} />);
    expect(screen.getByRole('tab', { name: 'All' })).toBeInTheDocument();
  });

  it('reports the filter that was chosen', async () => {
    const onChange = vi.fn();
    render(<StatusFilter value="all" onChange={onChange} counts={countByFilter(tasks)} />);

    await userEvent.click(screen.getByRole('tab', { name: 'Done 1' }));

    expect(onChange).toHaveBeenCalledWith('done');
  });
});

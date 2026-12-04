import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UpgradeDialog } from './UpgradeDialog';

function renderDialog(count: number, open = true) {
  const onClose = vi.fn();
  const onUpgrade = vi.fn();
  render(
    <UpgradeDialog
      open={open}
      workspaceId="team"
      count={count}
      onClose={onClose}
      onUpgrade={onUpgrade}
    />,
  );
  return { onClose, onUpgrade };
}

describe('UpgradeDialog', () => {
  it('is not shown while closed', () => {
    renderDialog(5, false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('explains the limit with the real count when the workspace is full', () => {
    renderDialog(5);

    const dialog = screen.getByRole('dialog', { name: 'You’ve reached your free plan limit' });
    expect(dialog).toHaveTextContent(
      'Your workspace currently has 5 of 5 tasks. Upgrade your plan to create more tasks.',
    );
    expect(screen.getByText('Limit reached')).toBeInTheDocument();
  });

  it('does not claim the limit was reached when there is still room', () => {
    renderDialog(3);

    const dialog = screen.getByRole('dialog', { name: 'Upgrade your plan' });
    expect(dialog).toHaveTextContent('Your Team workspace has 3 of 5 tasks on the free plan.');
    expect(screen.queryByText('Limit reached')).not.toBeInTheDocument();
  });

  it('closes with Not now and upgrades with Upgrade plan', async () => {
    const { onClose, onUpgrade } = renderDialog(5);

    await userEvent.click(screen.getByRole('button', { name: 'Upgrade plan' }));
    expect(onUpgrade).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

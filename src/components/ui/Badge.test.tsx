import { render, screen } from '@testing-library/react';
import { Avatar, AvatarStack } from './Avatar';
import { Badge } from './Badge';

describe('Badge', () => {
  it('shows its text, with an optional icon', () => {
    render(
      <Badge tone="success" icon={<svg data-testid="icon" />}>
        Done
      </Badge>,
    );
    expect(screen.getByText('Done')).toBeInTheDocument();
    expect(screen.getByTestId('icon')).toBeInTheDocument();
  });

  it('uses the tinted background and text colour of its tone', () => {
    render(<Badge tone="warning">Doing</Badge>);
    expect(screen.getByText('Doing')).toHaveClass('bg-warning-bg', 'text-warning');
  });

  it('is a label, not a control', () => {
    render(<Badge>To do</Badge>);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('Avatar', () => {
  it('is decorative: the person is named elsewhere', () => {
    render(<Avatar initials="SR" />);
    expect(screen.getByText('SR')).toHaveAttribute('aria-hidden', 'true');
  });

  it('stacks people as one labelled picture', () => {
    render(
      <AvatarStack
        label="2 team members"
        people={[
          { initials: 'SR', tone: 'primary' },
          { initials: 'PN', tone: 'success' },
        ]}
      />,
    );
    expect(screen.getByRole('img', { name: '2 team members' })).toBeInTheDocument();
  });
});

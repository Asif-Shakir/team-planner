import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button, buttonClasses } from './Button';

describe('Button', () => {
  it('is a plain button by default, so it never submits a form by accident', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'button');
  });

  it('calls onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does nothing when disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Save
      </Button>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onClick).not.toHaveBeenCalled();
  });

  describe('while loading', () => {
    it('says it is busy and ignores clicks, so a slow request cannot be sent twice', async () => {
      const onClick = vi.fn();
      render(
        <Button loading onClick={onClick}>
          Saving…
        </Button>,
      );
      const button = screen.getByRole('button', { name: 'Saving…' });

      await userEvent.click(button);

      expect(button).toHaveAttribute('aria-busy', 'true');
      expect(onClick).not.toHaveBeenCalled();
    });

    it('does not submit its form again', async () => {
      const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
      render(
        <form onSubmit={onSubmit}>
          <Button type="submit" loading>
            Saving…
          </Button>
        </form>,
      );

      await userEvent.click(screen.getByRole('button'));

      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('swaps the icon for the spinner', () => {
      const { container, rerender } = render(<Button icon={<i data-testid="icon" />}>Add</Button>);
      expect(screen.getByTestId('icon')).toBeInTheDocument();

      rerender(
        <Button loading icon={<i data-testid="icon" />}>
          Add
        </Button>,
      );

      expect(screen.queryByTestId('icon')).not.toBeInTheDocument();
      expect(container.querySelector('svg.animate-spin')).toBeInTheDocument();
    });

    it('is not marked busy otherwise', () => {
      render(<Button>Save</Button>);
      expect(screen.getByRole('button')).not.toHaveAttribute('aria-busy');
    });
  });

  describe('buttonClasses', () => {
    it('gives each variant its own fill', () => {
      expect(buttonClasses({ variant: 'primary' })).toContain('bg-primary');
      expect(buttonClasses({ variant: 'danger' })).toContain('bg-danger');
      expect(buttonClasses({ variant: 'secondary' })).toContain('border-border-strong');
      expect(buttonClasses({ variant: 'ghost' })).toContain('bg-transparent');
    });

    it('sets the heights from the design: 32, 36, 44 and 48', () => {
      expect(buttonClasses({ size: 'sm' })).toContain('h-8');
      expect(buttonClasses({ size: 'md' })).toContain('h-9');
      expect(buttonClasses({ size: 'lg' })).toContain('h-11');
      expect(buttonClasses({ size: 'xl' })).toContain('h-12');
    });

    it('lets a link look like a button', () => {
      render(
        <a href="/personal" className={buttonClasses({ variant: 'primary' })}>
          Go
        </a>,
      );
      expect(screen.getByRole('link', { name: 'Go' })).toHaveClass('bg-primary');
    });

    it('keeps extra classes', () => {
      expect(buttonClasses({ className: 'mt-4' })).toContain('mt-4');
    });
  });
});

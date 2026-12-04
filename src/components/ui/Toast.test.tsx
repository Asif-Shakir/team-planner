import { act, fireEvent, render, screen } from '@testing-library/react';
import { ToastProvider, useToast, type ToastOptions } from './Toast';

// These tests use fireEvent, not user-event: with fake timers, user-event's async waiting
// never completes under Vitest, and fireEvent is synchronous and exact about time.

/** A button that shows a toast when clicked. */
function Trigger({ options, label = 'Show' }: { options: ToastOptions; label?: string }) {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.show(options)}>
      {label}
    </button>
  );
}

function click(name: string) {
  fireEvent.click(screen.getByRole('button', { name }));
}

function setup(options: ToastOptions) {
  render(
    <ToastProvider>
      <Trigger options={options} />
    </ToastProvider>,
  );
  click('Show');
}

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the title and message', () => {
    setup({ kind: 'success', title: 'Task saved', message: 'Review plan was added.' });

    expect(screen.getByText('Task saved')).toBeInTheDocument();
    expect(screen.getByText('Review plan was added.')).toBeInTheDocument();
  });

  it('announces errors as alerts and everything else politely', () => {
    render(
      <ToastProvider>
        <Trigger label="Error" options={{ kind: 'error', title: 'Could not save' }} />
        <Trigger label="Info" options={{ kind: 'info', title: 'Heads up' }} />
      </ToastProvider>,
    );

    click('Error');
    click('Info');

    expect(screen.getByRole('alert')).toHaveTextContent('Could not save');
    expect(screen.getByRole('status')).toHaveTextContent('Heads up');
  });

  describe('going away', () => {
    it('a plain confirmation disappears by itself after 5 seconds', () => {
      setup({ kind: 'success', title: 'Task saved' });

      act(() => vi.advanceTimersByTime(4999));
      expect(screen.getByText('Task saved')).toBeInTheDocument();

      act(() => vi.advanceTimersByTime(1));
      expect(screen.queryByText('Task saved')).not.toBeInTheDocument();
    });

    it('is not kept alive by other toasts arriving: the 5 seconds count from its own start', () => {
      render(
        <ToastProvider>
          <Trigger label="First" options={{ kind: 'success', title: 'First saved' }} />
          <Trigger label="Second" options={{ kind: 'success', title: 'Second saved' }} />
        </ToastProvider>,
      );
      click('First');

      act(() => vi.advanceTimersByTime(3000));
      click('Second');
      act(() => vi.advanceTimersByTime(2000));

      expect(screen.queryByText('First saved')).not.toBeInTheDocument();
      expect(screen.getByText('Second saved')).toBeInTheDocument();
    });

    it('an error stays until dismissed', () => {
      setup({ kind: 'error', title: 'Could not save' });

      act(() => vi.advanceTimersByTime(60_000));

      expect(screen.getByText('Could not save')).toBeInTheDocument();
    });

    it('a toast with an action stays too, so Retry is never missed', () => {
      setup({ kind: 'info', title: 'Offline', action: { label: 'Retry', onClick: () => {} } });

      act(() => vi.advanceTimersByTime(60_000));

      expect(screen.getByText('Offline')).toBeInTheDocument();
    });

    it('closes with the dismiss button', () => {
      setup({ kind: 'error', title: 'Could not save' });

      click('Dismiss notification');

      expect(screen.queryByText('Could not save')).not.toBeInTheDocument();
    });
  });

  describe('action', () => {
    it('runs the action once and closes the toast', () => {
      const onClick = vi.fn();
      setup({ kind: 'error', title: 'Couldn’t update task', action: { label: 'Retry', onClick } });

      click('Retry');

      expect(onClick).toHaveBeenCalledTimes(1);
      expect(screen.queryByText('Couldn’t update task')).not.toBeInTheDocument();
    });

    it('can be dismissed without running the action', () => {
      const onClick = vi.fn();
      setup({ kind: 'error', title: 'Couldn’t update task', action: { label: 'Retry', onClick } });

      click('Dismiss');

      expect(onClick).not.toHaveBeenCalled();
      expect(screen.queryByText('Couldn’t update task')).not.toBeInTheDocument();
    });
  });

  it('shows at most three at once, keeping the newest', () => {
    let n = 0;
    function Burst() {
      const toast = useToast();
      return (
        <button
          type="button"
          onClick={() => toast.show({ kind: 'error', title: `Failure ${++n}` })}
        >
          Fail
        </button>
      );
    }
    render(
      <ToastProvider>
        <Burst />
      </ToastProvider>,
    );

    for (let i = 0; i < 5; i++) click('Fail');

    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual([
      expect.stringContaining('Failure 3'),
      expect.stringContaining('Failure 4'),
      expect.stringContaining('Failure 5'),
    ]);
  });

  it('lets code dismiss a toast by id', () => {
    function Controls() {
      const toast = useToast();
      return (
        <button
          type="button"
          onClick={() => toast.dismiss(toast.show({ kind: 'error', title: 'Gone at once' }))}
        >
          Flash
        </button>
      );
    }
    render(
      <ToastProvider>
        <Controls />
      </ToastProvider>,
    );

    click('Flash');

    expect(screen.queryByText('Gone at once')).not.toBeInTheDocument();
  });

  it('refuses to be used outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Trigger options={{ title: 'x' }} />)).toThrow(
      'useToast must be used inside <ToastProvider>',
    );
  });
});

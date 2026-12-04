import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from './ConfirmDialog';
import { Dialog, DialogBody, DialogFooter, DialogHeader } from './Dialog';

function Harness({
  startOpen = true,
  dismissible,
  onClose = () => {},
}: {
  startOpen?: boolean;
  dismissible?: boolean;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(startOpen);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <Dialog
        open={open}
        dismissible={dismissible}
        onClose={() => {
          onClose();
          setOpen(false);
        }}
      >
        <DialogHeader title="New task" description="Adds a task to Personal." />
        <DialogBody>
          <input aria-label="Title" />
        </DialogBody>
        <DialogFooter>
          <button type="button">Save</button>
        </DialogFooter>
      </Dialog>
    </>
  );
}

/** Esc in a real browser fires `cancel` first; jsdom does not, so the test sends it. */
function pressEscape(dialog: HTMLElement) {
  const event = new Event('cancel', { cancelable: true });
  fireEvent(dialog, event);
  return event;
}

describe('Dialog', () => {
  it('is not on screen until opened', () => {
    render(<Harness startOpen={false} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens as a modal dialog named by its title and described by its description', () => {
    render(<Harness />);

    const dialog = screen.getByRole('dialog', { name: 'New task' });

    expect(dialog).toHaveAttribute('open');
    expect(dialog).toHaveAccessibleDescription('Adds a task to Personal.');
  });

  it('opens when the parent asks', async () => {
    render(<Harness startOpen={false} />);

    await userEvent.click(screen.getByRole('button', { name: 'Open' }));

    expect(screen.getByRole('dialog', { name: 'New task' })).toBeInTheDocument();
  });

  it('shows what is inside it', () => {
    render(<Harness />);
    expect(screen.getByLabelText('Title')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  describe('closing', () => {
    it('asks the parent to close on Esc, and stops the browser closing it by itself', () => {
      const onClose = vi.fn();
      render(<Harness onClose={onClose} />);

      const event = pressEscape(screen.getByRole('dialog'));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(event.defaultPrevented).toBe(true);
    });

    it('closes from the close button', async () => {
      const onClose = vi.fn();
      render(<Harness onClose={onClose} />);

      await userEvent.click(screen.getByRole('button', { name: 'Close' }));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('closes when the dark area outside is clicked', () => {
      const onClose = vi.fn();
      render(<Harness onClose={onClose} />);
      const dialog = screen.getByRole('dialog');

      fireEvent.mouseDown(dialog);
      fireEvent.click(dialog);

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('stays open when something inside is clicked', async () => {
      const onClose = vi.fn();
      render(<Harness onClose={onClose} />);

      await userEvent.click(screen.getByLabelText('Title'));

      expect(onClose).not.toHaveBeenCalled();
    });

    it('stays open when a text selection starts inside and ends outside', () => {
      const onClose = vi.fn();
      render(<Harness onClose={onClose} />);
      const dialog = screen.getByRole('dialog');

      fireEvent.mouseDown(screen.getByLabelText('Title'));
      fireEvent.click(dialog); // the browser reports the release on the common ancestor

      expect(onClose).not.toHaveBeenCalled();
    });

    it('is not dismissed by Esc, the backdrop or the close button while a request runs', async () => {
      const onClose = vi.fn();
      render(<Harness dismissible={false} onClose={onClose} />);
      const dialog = screen.getByRole('dialog');

      const event = pressEscape(dialog);
      fireEvent.mouseDown(dialog);
      fireEvent.click(dialog);

      expect(event.defaultPrevented).toBe(true); // still stops the browser closing it
      expect(onClose).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled();
    });

    it('stays in step with the parent if the browser closes it anyway', () => {
      const onClose = vi.fn();
      render(<Harness onClose={onClose} />);

      fireEvent(screen.getByRole('dialog'), new Event('close'));

      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('refuses dialog parts used outside a dialog', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<DialogHeader title="Lost" />)).toThrow('inside <Dialog>');
  });
});

describe('ConfirmDialog', () => {
  function setup(props: Partial<React.ComponentProps<typeof ConfirmDialog>> = {}) {
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        onClose={onClose}
        onConfirm={onConfirm}
        title="Delete this task?"
        description="“Fix date picker” will be permanently deleted."
        confirmLabel="Delete task"
        loadingLabel="Deleting…"
        {...props}
      />,
    );
    return { onClose, onConfirm };
  }

  it('is an alert dialog with the question and its consequence', () => {
    setup();

    const dialog = screen.getByRole('alertdialog', { name: 'Delete this task?' });

    expect(dialog).toHaveAccessibleDescription('“Fix date picker” will be permanently deleted.');
  });

  it('confirms with the confirm button', async () => {
    const { onConfirm, onClose } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Delete task' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('cancels with the cancel button and on Esc, without confirming', async () => {
    const { onConfirm, onClose } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    pressEscape(screen.getByRole('alertdialog'));

    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('puts the safe choice first, so Enter right after opening never deletes', () => {
    setup();
    const [first] = screen.getAllByRole('button');
    expect(first).toHaveTextContent('Cancel');
  });

  describe('while the request runs', () => {
    it('shows the busy label, blocks both buttons and cannot be dismissed', async () => {
      const { onConfirm, onClose } = setup({ loading: true });
      const confirm = screen.getByRole('button', { name: 'Deleting…' });

      await userEvent.click(confirm);
      pressEscape(screen.getByRole('alertdialog'));

      expect(confirm).toHaveAttribute('aria-busy', 'true');
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
      expect(onConfirm).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  it('uses the danger style for destructive actions and primary otherwise', () => {
    const { unmount } = render(
      <ConfirmDialog
        open
        onClose={() => {}}
        onConfirm={() => {}}
        title="t"
        description="d"
        confirmLabel="Delete"
      />,
    );
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveClass('bg-danger');
    unmount();

    render(
      <ConfirmDialog
        open
        tone="primary"
        onClose={() => {}}
        onConfirm={() => {}}
        title="t"
        description="d"
        confirmLabel="Continue"
      />,
    );
    expect(screen.getByRole('button', { name: 'Continue' })).toHaveClass('bg-primary');
  });
});

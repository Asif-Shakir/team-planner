import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DateField } from './DateField';
import { SelectField } from './SelectField';
import { TextField } from './TextField';

describe('TextField', () => {
  it('is labelled, so clicking the label or using a screen reader finds the input', () => {
    render(<TextField label="Title" defaultValue="" />);
    expect(screen.getByLabelText('Title')).toHaveAttribute('type', 'text');
  });

  it('accepts typing', async () => {
    render(<TextField label="Title" />);
    await userEvent.type(screen.getByLabelText('Title'), 'Review plan');
    expect(screen.getByLabelText('Title')).toHaveValue('Review plan');
  });

  describe('required', () => {
    it('shows a red asterisk and sets aria-required', () => {
      render(<TextField label="Title" required />);

      expect(screen.getByLabelText(/Title/)).toHaveAttribute('aria-required', 'true');
      expect(screen.getByText('*')).toHaveAttribute('aria-hidden', 'true');
    });

    it('does not use the native required attribute, which would show the browser’s own bubble', () => {
      render(<TextField label="Title" required />);
      // (toBeRequired would also pass for aria-required, so check the attribute itself.)
      expect(screen.getByLabelText(/Title/)).not.toHaveAttribute('required');
    });

    it('shows nothing when not required', () => {
      render(<TextField label="Title" />);
      expect(screen.queryByText('*')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Title')).not.toHaveAttribute('aria-required');
    });
  });

  describe('error', () => {
    it('is shown, marks the input invalid and is linked to it', () => {
      render(<TextField label="Title" error="Enter a task title." />);
      const input = screen.getByLabelText('Title');

      expect(input).toBeInvalid();
      expect(input).toHaveAccessibleDescription('Enter a task title.');
    });

    it('replaces the helper text', () => {
      render(<TextField label="Title" helper="Keep it short." error="Enter a task title." />);

      expect(screen.queryByText('Keep it short.')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Title')).toHaveAccessibleDescription('Enter a task title.');
    });

    it('is not marked invalid when there is none', () => {
      render(<TextField label="Title" />);
      expect(screen.getByLabelText('Title')).toBeValid();
    });
  });

  it('describes the input with its helper text', () => {
    render(<TextField label="Title" helper="Keep it short and action led." />);
    expect(screen.getByLabelText('Title')).toHaveAccessibleDescription(
      'Keep it short and action led.',
    );
  });

  describe('counter', () => {
    it('shows how many characters are used', () => {
      render(<TextField label="Title" value="Review" onChange={() => {}} counterMax={80} />);
      expect(screen.getByText('6/80')).toBeInTheDocument();
    });

    it('turns red when over the limit, without stopping the typing', () => {
      render(<TextField label="Title" value="abcdef" onChange={() => {}} counterMax={5} />);
      expect(screen.getByText('6/5')).toHaveClass('text-error');
      expect(screen.getByLabelText('Title')).not.toHaveAttribute('maxlength');
    });

    it('is absent unless asked for', () => {
      render(<TextField label="Title" value="x" onChange={() => {}} />);
      expect(screen.queryByText(/\/\d+/)).not.toBeInTheDocument();
    });
  });

  it('can be disabled, for example while saving', () => {
    render(<TextField label="Title" disabled />);
    expect(screen.getByLabelText('Title')).toBeDisabled();
  });

  it('passes a ref to the input so a form can focus the first invalid field', () => {
    const ref = createRef<HTMLInputElement>();
    render(<TextField label="Title" ref={ref} />);

    ref.current?.focus();

    expect(screen.getByLabelText('Title')).toHaveFocus();
  });

  it('keeps ids unique when two fields are on screen', () => {
    render(
      <>
        <TextField label="First" />
        <TextField label="Second" />
      </>,
    );
    expect(screen.getByLabelText('First').id).not.toBe(screen.getByLabelText('Second').id);
  });
});

describe('DateField', () => {
  it('is a native date input holding YYYY-MM-DD', () => {
    render(<DateField label="Due date" defaultValue="2026-12-10" />);
    const input = screen.getByLabelText('Due date');

    expect(input).toHaveAttribute('type', 'date');
    expect(input).toHaveValue('2026-12-10');
  });

  it('reports a change in the same format', async () => {
    const onChange = vi.fn();
    render(<DateField label="Due date" onChange={onChange} />);

    await userEvent.type(screen.getByLabelText('Due date'), '2026-12-24');

    expect(onChange).toHaveBeenCalled();
  });

  it('shows required, error and its link to the input', () => {
    render(<DateField label="Due date" required error="Choose a due date." />);
    const input = screen.getByLabelText(/Due date/);

    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('Choose a due date.');
  });
});

describe('SelectField', () => {
  const statuses = [
    { value: 'todo', label: 'To do' },
    { value: 'doing', label: 'Doing' },
    { value: 'done', label: 'Done' },
  ];

  it('lists the options and selects the first', () => {
    render(<SelectField label="Status" options={statuses} />);

    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'To do',
      'Doing',
      'Done',
    ]);
    expect(screen.getByLabelText('Status')).toHaveValue('todo');
  });

  it('changes the value', async () => {
    const onChange = vi.fn();
    render(<SelectField label="Status" options={statuses} onChange={onChange} />);

    await userEvent.selectOptions(screen.getByLabelText('Status'), 'done');

    expect(screen.getByLabelText('Status')).toHaveValue('done');
    expect(onChange).toHaveBeenCalled();
  });

  it('can show a small icon for the chosen value', () => {
    render(
      <SelectField label="Status" options={statuses} leadingIcon={<svg data-testid="dot" />} />,
    );
    expect(screen.getByTestId('dot')).toBeInTheDocument();
  });

  it('shows an error linked to the select', () => {
    render(<SelectField label="Status" options={statuses} error="Choose a status." />);
    expect(screen.getByLabelText('Status')).toHaveAccessibleDescription('Choose a status.');
  });
});

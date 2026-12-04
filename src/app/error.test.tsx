import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ErrorPage from './error';

describe('error page', () => {
  it('says what happened, reassures, and offers Try again and a way out', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ErrorPage error={new Error('boom')} retry={() => {}} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Something went wrong');
    expect(screen.getByText(/Your tasks are safe in this browser/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Personal' })).toHaveAttribute(
      'href',
      '/personal',
    );
  });

  it('asks the page to render again when Try again is pressed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const retry = vi.fn();
    render(<ErrorPage error={new Error('boom')} retry={retry} />);

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('logs the error so it can be found, and never shows its details to the user', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Error('secret internal detail');

    render(<ErrorPage error={error} retry={() => {}} />);

    expect(log).toHaveBeenCalledWith(error);
    expect(screen.queryByText(/secret internal detail/)).not.toBeInTheDocument();
  });

  it('copes with something that is not an Error being thrown', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ErrorPage error="just a string" retry={() => {}} />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});

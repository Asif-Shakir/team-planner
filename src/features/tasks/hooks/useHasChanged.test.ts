import { renderHook } from '@testing-library/react';
import { useHasChanged } from './useHasChanged';

describe('useHasChanged', () => {
  it('is false for the value it starts with', () => {
    const { result, rerender } = renderHook(({ value }) => useHasChanged(value), {
      initialProps: { value: 'todo' },
    });
    expect(result.current).toBe(false);
    rerender({ value: 'todo' });
    expect(result.current).toBe(false);
  });

  it('turns true once the value differs, and stays true', () => {
    const { result, rerender } = renderHook(({ value }) => useHasChanged(value), {
      initialProps: { value: 'todo' },
    });
    rerender({ value: 'done' });
    expect(result.current).toBe(true);
    rerender({ value: 'todo' });
    expect(result.current).toBe(true);
  });
});

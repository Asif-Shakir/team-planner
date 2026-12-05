import { act } from '@testing-library/react';

export async function inAct<T>(action: () => Promise<T>): Promise<T> {
  let value!: T;
  await act(async () => {
    value = await action();
  });
  return value;
}

export function createGate() {
  let held: Array<() => void> | null = null;

  return {
    wait(): Promise<void> {
      const queue = held;
      if (!queue) return Promise.resolve();
      return new Promise<void>((resolve) => queue.push(resolve));
    },
    hold() {
      held = [];
    },
    release() {
      const queue = held ?? [];
      held = null;
      queue.forEach((resolve) => resolve());
    },
  };
}

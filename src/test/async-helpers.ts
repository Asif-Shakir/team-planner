import { act } from '@testing-library/react';

/** Runs an async action inside `act` and returns what it returned. */
export async function inAct<T>(action: () => Promise<T>): Promise<T> {
  let value!: T;
  await act(async () => {
    value = await action();
  });
  return value;
}

/**
 * A `wait` for the fake API that tests can close and open.
 * While closed, every request stays in flight, so a test can look at the "saving" state.
 */
export function createGate() {
  let held: Array<() => void> | null = null;

  return {
    wait(): Promise<void> {
      const queue = held;
      if (!queue) return Promise.resolve();
      return new Promise<void>((resolve) => queue.push(resolve));
    },
    /** From now on, requests wait until `release` is called. */
    hold() {
      held = [];
    },
    /** Lets every waiting request continue, and stops holding new ones. */
    release() {
      const queue = held ?? [];
      held = null;
      queue.forEach((resolve) => resolve());
    },
  };
}

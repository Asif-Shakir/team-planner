import { describe, expect, it } from 'vitest';
import { z } from 'zod';

// Temporary check that Vitest, jsdom, path aliases and Zod all work together.
// Removed in Step 3 once real domain tests exist.
describe('toolchain smoke test', () => {
  it('runs in a browser-like environment', () => {
    window.localStorage.setItem('probe', '1');
    expect(window.localStorage.getItem('probe')).toBe('1');
  });

  it('validates with zod', () => {
    expect(z.string().min(1).safeParse('').success).toBe(false);
  });
});

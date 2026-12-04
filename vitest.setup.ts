import '@testing-library/jest-dom/vitest';

// With `globals: true`, React Testing Library unmounts rendered components after each
// test on its own. Storage is cleared here so no test sees another test's tasks.
afterEach(() => {
  window.localStorage.clear();
});

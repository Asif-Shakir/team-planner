import '@testing-library/jest-dom/vitest';

// With `globals: true`, React Testing Library unmounts rendered components after each
// test on its own. Mocks are restored first, so a test that fakes a blocked localStorage
// cannot break this cleanup. Storage is then cleared so no test sees another test's tasks.
afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

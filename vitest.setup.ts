import '@testing-library/jest-dom/vitest';

// jsdom does not implement the modal methods of <dialog>. This stand-in keeps the same `open`
// state and `close` event, so tests can check what the app shows. Focus trapping and the
// backdrop are browser features and are checked in a real browser instead.
HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
  if (!this.open) return;
  this.removeAttribute('open');
  this.dispatchEvent(new Event('close'));
};

// With `globals: true`, React Testing Library unmounts rendered components after each
// test on its own. Mocks are restored first, so a test that fakes a blocked localStorage
// cannot break this cleanup. Storage is then cleared so no test sees another test's tasks.
afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

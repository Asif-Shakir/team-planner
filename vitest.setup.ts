import '@testing-library/jest-dom/vitest';

// jsdom does not implement the modal methods of <dialog>. This stand-in keeps the same `open`
// state and `close` event, and does what a browser does with focus: remember what had focus
// when the dialog opened and give it back on close. If that element is gone by then, focus
// is lost, as in a browser. Focus trapping and the backdrop are checked in a real browser.
const focusBeforeOpen = new WeakMap<HTMLDialogElement, Element | null>();

HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
  focusBeforeOpen.set(this, document.activeElement);
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
  if (!this.open) return;
  this.removeAttribute('open');

  const previous = focusBeforeOpen.get(this);
  if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
  else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();

  this.dispatchEvent(new Event('close'));
};

// With `globals: true`, React Testing Library unmounts rendered components after each
// test on its own. Mocks are restored first, so a test that fakes a blocked localStorage
// cannot break this cleanup. Storage is then cleared so no test sees another test's tasks.
afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

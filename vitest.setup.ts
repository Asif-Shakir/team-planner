import '@testing-library/jest-dom/vitest';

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

HTMLElement.prototype.showPopover = function showPopover(this: HTMLElement) {
  this.style.display = 'block';
};
HTMLElement.prototype.hidePopover = function hidePopover(this: HTMLElement) {
  this.style.display = 'none';
};

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

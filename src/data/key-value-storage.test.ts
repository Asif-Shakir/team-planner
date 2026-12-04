import { StorageError } from '@/domain/errors';
import { createBrowserStorage } from './key-value-storage';

describe('createBrowserStorage', () => {
  it('reads and writes through the browser localStorage', () => {
    const storage = createBrowserStorage();
    storage.setItem('probe', 'value');
    expect(window.localStorage.getItem('probe')).toBe('value');
    expect(storage.getItem('probe')).toBe('value');
  });

  it('does not touch localStorage until it is used, so creating it is safe on the server', () => {
    const access = vi.spyOn(window, 'localStorage', 'get');
    createBrowserStorage();
    expect(access).not.toHaveBeenCalled();
  });

  it('reports a StorageError when the browser blocks storage access', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError');
    });
    expect(() => createBrowserStorage().getItem('probe')).toThrow(StorageError);
  });
});

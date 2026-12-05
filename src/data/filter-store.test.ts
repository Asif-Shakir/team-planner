import type { KeyValueStorage } from './key-value-storage';
import { createFilterStores } from './filter-store';

const browserStorage: KeyValueStorage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

describe('filter stores', () => {
  it('start on All tasks in both workspaces', () => {
    const stores = createFilterStores(browserStorage);
    expect(stores.personal.get()).toBe('all');
    expect(stores.team.get()).toBe('all');
  });

  it('keep a separate filter for each workspace', () => {
    const stores = createFilterStores(browserStorage);
    stores.team.set('doing');
    expect(stores.team.get()).toBe('doing');
    expect(stores.personal.get()).toBe('all');
  });

  it('remember each filter after a refresh', () => {
    const first = createFilterStores(browserStorage);
    first.team.set('done');
    first.personal.set('todo');

    const afterRefresh = createFilterStores(browserStorage);
    expect(afterRefresh.team.get()).toBe('done');
    expect(afterRefresh.personal.get()).toBe('todo');
  });

  it('ignore a saved filter that is not a real one', () => {
    window.localStorage.setItem('team-planner:v1:filter:team', 'archived');
    expect(createFilterStores(browserStorage).team.get()).toBe('all');
  });
});

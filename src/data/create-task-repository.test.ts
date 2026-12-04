import { buildTask } from '@/test/fixtures';
import { createTaskRepository } from './create-task-repository';
import { FAKE_API_DELAY_MS } from './fake-task-api';

describe('createTaskRepository', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps tasks across a page refresh, using the real fake API and browser storage', async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0.99); // no simulated failures
    const task = buildTask({ id: 'p-1', workspaceId: 'personal' });

    const beforeRefresh = createTaskRepository();
    const created = beforeRefresh.create(task);
    await vi.advanceTimersByTimeAsync(FAKE_API_DELAY_MS);
    await created;

    const afterRefresh = createTaskRepository(); // a refresh builds everything again
    const listed = afterRefresh.list('personal');
    await vi.advanceTimersByTimeAsync(FAKE_API_DELAY_MS);

    expect(await listed).toEqual([task]);
  });
});

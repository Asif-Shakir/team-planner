import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { TaskPlannerProvider } from '@/features/tasks/TaskPlannerProvider';
import { createTestPlanner } from './test-planner';

/** Renders a component inside the real provider, over the test planner (instant fake API). */
export function renderWithPlanner(ui: ReactElement, planner = createTestPlanner()) {
  const view = render(
    <TaskPlannerProvider dependencies={{ service: planner.service, roleStore: planner.roleStore }}>
      {ui}
    </TaskPlannerProvider>,
  );
  return { ...view, planner };
}

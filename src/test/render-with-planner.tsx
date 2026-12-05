import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { ToastProvider } from '@/components/ui/Toast';
import { ThemeProvider } from '@/features/shell/ThemeProvider';
import { TaskPlannerProvider } from '@/features/tasks/TaskPlannerProvider';
import { UpgradeProvider } from '@/features/tasks/UpgradeProvider';
import { createTestPlanner } from './test-planner';

export function renderWithPlanner(ui: ReactElement, planner = createTestPlanner()) {
  const view = render(
    <ThemeProvider>
      <TaskPlannerProvider
        dependencies={{
          service: planner.service,
          roleStore: planner.roleStore,
          filterStores: planner.filterStores,
        }}
      >
        <ToastProvider>
          <UpgradeProvider>{ui}</UpgradeProvider>
        </ToastProvider>
      </TaskPlannerProvider>
    </ThemeProvider>,
  );
  return { ...view, planner };
}

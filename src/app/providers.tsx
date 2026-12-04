'use client';

import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui/Toast';
import { TaskPlannerProvider } from '@/features/tasks/TaskPlannerProvider';
import { UpgradeProvider } from '@/features/tasks/UpgradeProvider';

/**
 * Everything that must outlive a page change. Because it sits above the pages, moving between
 * Personal and Team keeps the loaded tasks instead of fetching them again.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <TaskPlannerProvider>
      <ToastProvider>
        <UpgradeProvider>{children}</UpgradeProvider>
      </ToastProvider>
    </TaskPlannerProvider>
  );
}

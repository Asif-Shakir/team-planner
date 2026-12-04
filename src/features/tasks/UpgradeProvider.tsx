'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useToast } from '@/components/ui/Toast';
import type { WorkspaceId } from '@/domain/workspace';
import { UpgradeDialog } from './components/UpgradeDialog';
import { useWorkspaceTasks } from './hooks/useWorkspaceTasks';

interface UpgradeApi {
  /** Opens the Upgrade dialog for one workspace. */
  openUpgrade: (workspaceId: WorkspaceId) => void;
}

const UpgradeContext = createContext<UpgradeApi | null>(null);

/**
 * Owns the single Upgrade dialog, so any screen can open it: the page when the sixth task is
 * attempted, the capacity meter and the sidebar's plan card. Place it inside the task planner
 * and toast providers.
 */
export function UpgradeProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<{ workspaceId: WorkspaceId; open: boolean }>({
    workspaceId: 'personal',
    open: false,
  });
  const toast = useToast();
  const { count } = useWorkspaceTasks(target.workspaceId);

  const openUpgrade = useCallback(
    (workspaceId: WorkspaceId) => setTarget({ workspaceId, open: true }),
    [],
  );
  const api = useMemo(() => ({ openUpgrade }), [openUpgrade]);

  function close() {
    setTarget((current) => ({ ...current, open: false }));
  }

  function handleUpgrade() {
    close();
    toast.show({
      kind: 'info',
      title: 'Upgrades aren’t available yet',
      message: 'This demo has no billing, so your workspace stays on the free plan.',
    });
  }

  return (
    <UpgradeContext value={api}>
      {children}
      <UpgradeDialog
        open={target.open}
        workspaceId={target.workspaceId}
        count={count}
        onClose={close}
        onUpgrade={handleUpgrade}
      />
    </UpgradeContext>
  );
}

export function useUpgrade(): UpgradeApi {
  const api = useContext(UpgradeContext);
  if (!api) throw new Error('useUpgrade must be used inside <UpgradeProvider>');
  return api;
}

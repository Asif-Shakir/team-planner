'use client';

import { CircleArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogDescription, DialogTitle } from '@/components/ui/Dialog';
import { isAtLimit, TASK_LIMIT } from '@/domain/task-limit';
import { WORKSPACE_LABELS, type WorkspaceId } from '@/domain/workspace';
import { CapacityMeter } from './CapacityMeter';

/**
 * Shown when someone tries to add a task past the free plan limit, or asks to upgrade. There
 * is no billing in this app, so the upgrade is simulated: the button explains that.
 */
export function UpgradeDialog({
  open,
  workspaceId,
  count,
  onClose,
  onUpgrade,
}: {
  open: boolean;
  workspaceId: WorkspaceId;
  /** How many tasks that workspace holds right now. */
  count: number;
  onClose: () => void;
  onUpgrade: () => void;
}) {
  const reached = isAtLimit(count);

  return (
    <Dialog open={open} onClose={onClose} size="upgrade" mobile="sheet">
      {open && (
        <>
          <div className="flex flex-col gap-4 px-6 pt-6 pb-5">
            <span
              aria-hidden="true"
              className="bg-primary-subtle text-primary grid size-10 place-items-center rounded-lg"
            >
              <CircleArrowUp className="size-5" />
            </span>
            <div>
              <DialogTitle>
                {reached ? 'You’ve reached your free plan limit' : 'Upgrade your plan'}
              </DialogTitle>
              <DialogDescription className="text-body mt-1.5">
                {reached
                  ? `Your workspace currently has ${count} of ${TASK_LIMIT} tasks. Upgrade your plan to create more tasks.`
                  : `Your ${WORKSPACE_LABELS[workspaceId]} workspace has ${count} of ${TASK_LIMIT} tasks on the free plan. Upgrade to create more.`}
              </DialogDescription>
            </div>
            <div className="border-border bg-surface-subtle rounded-md border p-3">
              <CapacityMeter count={count} />
            </div>
            {reached && (
              <p className="text-body-sm text-text-secondary">
                You can also remove tasks you no longer need to free up space.
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2 px-6 pb-6 md:flex-row-reverse md:justify-start">
            <Button
              variant="primary"
              size="responsive"
              onClick={onUpgrade}
              className="max-md:w-full"
            >
              Upgrade plan
            </Button>
            <Button
              variant="secondary"
              size="responsive"
              onClick={onClose}
              className="max-md:w-full"
            >
              Not now
            </Button>
          </div>
        </>
      )}
    </Dialog>
  );
}

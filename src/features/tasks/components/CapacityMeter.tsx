import { Button } from '@/components/ui/Button';
import { cn } from '@/components/ui/cn';
import { TASK_LIMIT } from '@/domain/task-limit';

/**
 * How much of the free plan a workspace has used: one segment per task slot and a sentence.
 * At the limit it turns amber and says so, with a way to upgrade when `onUpgrade` is given.
 */
export function CapacityMeter({ count, onUpgrade }: { count: number; onUpgrade?: () => void }) {
  const full = count >= TASK_LIMIT;

  return (
    <div
      role="group"
      aria-label={`${count} of ${TASK_LIMIT} tasks used`}
      className="flex flex-wrap items-center gap-x-2.5 gap-y-1"
    >
      <span aria-hidden="true" className="flex gap-0.75">
        {Array.from({ length: TASK_LIMIT }, (_, index) => (
          <span
            key={index}
            className={cn(
              'h-1.5 w-3.5 rounded-[2px]',
              index < count ? (full ? 'bg-warning' : 'bg-primary') : 'bg-border',
            )}
          />
        ))}
      </span>
      <span className="text-body-sm text-text-secondary">
        <strong className="text-text font-semibold tabular-nums">{count}</strong> of {TASK_LIMIT}{' '}
        tasks
      </span>
      {full && (
        <>
          <span className="text-body-sm text-warning font-medium">Limit reached</span>
          {onUpgrade && (
            <Button variant="link" size="inline" onClick={onUpgrade}>
              Upgrade
            </Button>
          )}
        </>
      )}
    </div>
  );
}

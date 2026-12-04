import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';

/** The Add task button in the page header. Tablets and desktops only; phones get the floating one. */
export function AddTaskButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="primary"
      size="responsive"
      icon={<Plus aria-hidden="true" />}
      onClick={onClick}
      className="max-md:hidden"
    >
      Add task
    </Button>
  );
}

/** The same action on phones: a button that floats over the list, within thumb reach. */
export function FloatingAddTaskButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="bg-primary text-button hover:bg-primary-hover active:bg-primary-active fixed right-4 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] z-30 inline-flex h-13 cursor-pointer items-center gap-2 rounded-[14px] px-5 text-white shadow-lg transition-colors duration-120 md:hidden"
    >
      <Plus aria-hidden="true" className="size-5" />
      Add task
    </button>
  );
}

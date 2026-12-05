import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';

export function ErrorPanel({
  title,
  message,
  headingLevel = 2,
  children,
}: {
  title: string;
  message: string;
  headingLevel?: 1 | 2;
  children?: ReactNode;
}) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';

  return (
    <div
      role="alert"
      className="animate-rise flex flex-col items-center gap-4 px-6 py-12 text-center md:py-18"
    >
      <span className="bg-error-bg text-error grid size-12 place-items-center rounded-full">
        <CircleAlert aria-hidden="true" className="size-6" />
      </span>
      <div className="max-w-95">
        <Heading className="text-dialog-title text-text">{title}</Heading>
        <p className="text-body text-text-secondary mt-1.5">{message}</p>
      </div>
      {children && <div className="flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

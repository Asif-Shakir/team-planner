import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';

/**
 * A centred "something went wrong" message with room for actions below it. Announced to
 * screen readers when it appears. Used for a list that failed to load and for error pages.
 */
export function ErrorPanel({
  title,
  message,
  headingLevel = 2,
  children,
}: {
  title: string;
  message: string;
  /** `1` when the panel is the whole page's content, so the page still has a main heading. */
  headingLevel?: 1 | 2;
  /** Buttons or links, such as Retry. */
  children?: ReactNode;
}) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';

  return (
    <div role="alert" className="flex flex-col items-center gap-4 px-6 py-12 text-center md:py-18">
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

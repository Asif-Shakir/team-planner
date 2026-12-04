'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { RotateCw } from 'lucide-react';
import { Button, buttonClasses } from '@/components/ui/Button';
import { ErrorPanel } from '@/components/ui/ErrorPanel';

/**
 * Shown when something unexpected breaks while a page is on screen. It replaces only the page,
 * so the navigation stays. Next passes `retry`, which asks the page to render again.
 * Tasks are kept in the browser, so nothing is lost.
 */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="border-border bg-surface rounded-lg border shadow-xs">
      <ErrorPanel
        headingLevel={1}
        title="Something went wrong"
        message="We couldn’t show this page. Your tasks are safe in this browser. Try again, or go back to Personal."
      >
        <Button variant="primary" icon={<RotateCw aria-hidden="true" />} onClick={() => retry()}>
          Try again
        </Button>
        <Link href="/personal" className={buttonClasses({ variant: 'secondary' })}>
          Go to Personal
        </Link>
      </ErrorPanel>
    </section>
  );
}

import Link from 'next/link';
import { buttonClasses } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <section className="border-border bg-surface flex flex-col items-center gap-2 rounded-xl border px-6 py-14 text-center">
      <h1 className="text-page-title-sm md:text-page-title">Page not found</h1>
      <p className="text-body text-text-secondary max-w-sm">
        That address doesn’t lead anywhere. Your tasks are safe in your workspaces.
      </p>
      <Link
        href="/personal"
        className={buttonClasses({ variant: 'primary', size: 'responsive', className: 'mt-4' })}
      >
        Go to Personal
      </Link>
    </section>
  );
}

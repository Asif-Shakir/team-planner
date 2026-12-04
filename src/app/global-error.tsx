'use client';

import { useEffect } from 'react';
import './globals.css';

/**
 * The last safety net: it only appears if the page frame itself (the root layout) breaks. It
 * replaces the whole document, so it brings its own html and body and uses only plain markup.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="bg-bg text-text grid min-h-dvh place-items-center p-6 font-sans">
        <title>Something went wrong · Team Planner</title>
        <main className="border-border bg-surface max-w-md rounded-lg border p-8 text-center shadow-xs">
          <h1 className="text-page-title-sm">Something went wrong</h1>
          <p className="text-body text-text-secondary mt-2">
            Team Planner couldn’t start. Your tasks are safe in this browser.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            className="bg-primary text-button hover:bg-primary-hover mt-5 h-11 cursor-pointer rounded-sm px-4.5 text-white"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}

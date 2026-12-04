// TEMPORARY: token check page for Step 2. Replaced by the real routes in Step 6.

const colours = [
  ['bg-primary', 'primary'],
  ['bg-primary-hover', 'primary-hover'],
  ['bg-primary-active', 'primary-active'],
  ['bg-primary-subtle', 'primary-subtle'],
  ['bg-secondary', 'secondary'],
  ['bg-success-bg', 'success-bg'],
  ['bg-warning-bg', 'warning-bg'],
  ['bg-error-bg', 'error-bg'],
  ['bg-danger', 'danger'],
  ['bg-info-bg', 'info-bg'],
  ['bg-sunken', 'sunken'],
  ['bg-skeleton', 'skeleton'],
] as const;

export default function TokenCheck() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <h1 className="text-page-title">Token check</h1>
      <p className="text-body-sm text-text-secondary">
        Temporary page. Every style below comes from the theme in globals.css.
      </p>

      <section className="border-border bg-surface flex flex-wrap gap-3 rounded-lg border p-4 shadow-xs">
        {colours.map(([className, name]) => (
          <div key={name} className="flex flex-col items-center gap-1">
            <div className={`${className} border-border-strong size-12 rounded-md border`} />
            <span className="text-label text-text-tertiary">{name}</span>
          </div>
        ))}
      </section>

      <section className="border-border bg-surface flex flex-col gap-1 rounded-lg border p-4">
        <p className="text-page-title">Page title 24</p>
        <p className="text-dialog-title">Dialog title 18</p>
        <p className="text-section-title">Section title 16</p>
        <p className="text-card-title">Card title 14 medium</p>
        <p className="text-body">Body 14 regular</p>
        <p className="text-body-sm text-text-secondary">Secondary 13</p>
        <p className="text-label text-text-tertiary">Label 12 medium</p>
        <p className="text-overline text-text-tertiary uppercase">Overline 11</p>
      </section>

      <section className="flex flex-wrap items-center gap-3">
        <button className="bg-primary text-button hover:bg-primary-hover h-9 rounded-sm px-4 text-white shadow-xs">
          Save task
        </button>
        <button className="bg-surface text-button border-border-strong h-9 rounded-sm border px-4">
          Cancel
        </button>
        <div className="bg-surface text-body-sm rounded-lg p-3 shadow-md">shadow-md</div>
        <div className="bg-surface text-body-sm rounded-xl p-3 shadow-lg">shadow-lg</div>
        <input
          aria-label="Focus check"
          placeholder="Tab here to see the focus ring"
          className="border-border-strong bg-surface text-input h-9 rounded-sm border px-3"
        />
      </section>
    </main>
  );
}

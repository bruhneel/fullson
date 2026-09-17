// Standard page title row with an optional right-aligned action (usually an Add button).
export default function PageHeader({ title, subtitle, action }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-headline-lg text-ink">{title}</h1>
        {subtitle && <p className="text-body-md text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

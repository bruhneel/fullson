import { AlertTriangle } from 'lucide-react';
import Card from './Card.jsx';
import Loader from './Loader.jsx';
import EmptyState from './EmptyState.jsx';

// Card wrapper for charts with title, an optional filter slot, and loading/empty/error states.
export default function ChartCard({
  title,
  action,
  loading = false,
  error = null,
  empty = false,
  emptyText = 'No data for this range.',
  children,
  className,
  minHeight = 260,
  summary, // text alternative read by screen readers in place of the chart
}) {
  return (
    <Card title={title} action={action} className={className}>
      <div style={{ minHeight }}>
        {loading ? (
          <Loader block />
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-danger">
            <AlertTriangle size={22} />
            <p className="text-body-sm">{typeof error === 'string' ? error : 'Could not load chart.'}</p>
          </div>
        ) : empty ? (
          <EmptyState title="Nothing to chart" description={emptyText} />
        ) : (
          <>
            {summary && <p className="sr-only">{summary}</p>}
            <div aria-hidden={summary ? true : undefined}>{children}</div>
          </>
        )}
      </div>
    </Card>
  );
}

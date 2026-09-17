import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react';
import EmptyState from './EmptyState.jsx';
import { cn } from '../../utils/cn.js';

// Sortable table with an empty state and horizontal scroll on small screens.
// columns: [{ key, header, sortable?, align?, render?(row), sortValue?(row) }]
export default function Table({ columns, data = [], getRowKey, emptyState, className }) {
  const [sort, setSort] = useState({ key: null, dir: 'asc' });

  const sorted = useMemo(() => {
    if (!sort.key) return data;
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return data;
    const val = col.sortValue || ((row) => row[col.key]);
    const factor = sort.dir === 'asc' ? 1 : -1;
    return [...data].sort((a, b) => {
      const av = val(a);
      const bv = val(b);
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * factor;
      return String(av).localeCompare(String(bv)) * factor;
    });
  }, [data, sort, columns]);

  const toggleSort = (key) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));

  if (data.length === 0) {
    return emptyState || <EmptyState title="No records" description="Data will appear here once added." />;
  }

  const alignClass = (a) => (a === 'right' ? 'text-right' : a === 'center' ? 'text-center' : 'text-left');

  return (
    <div className={cn('-mx-2 overflow-x-auto px-2', className)}>
      <table className="w-full border-collapse text-body-sm">
        <thead>
          <tr className="border-b border-ink/[0.08] text-label-sm text-muted">
            {columns.map((col) => {
              const active = sort.key === col.key;
              return (
                <th key={col.key} scope="col" className={cn('whitespace-nowrap px-3 py-3 font-medium', alignClass(col.align))}>
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      aria-label={`Sort by ${typeof col.header === 'string' ? col.header : col.key}`}
                      className={cn(
                        'inline-flex items-center gap-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus',
                        active && 'text-ink',
                        col.align === 'right' && 'flex-row-reverse',
                      )}
                    >
                      {col.header}
                      {active ? (
                        sort.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                      ) : (
                        <ChevronsUpDown size={14} className="opacity-50" />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, i) => (
            <tr
              key={getRowKey ? getRowKey(row) : i}
              className="border-b border-ink/[0.05] text-ink transition-colors hover:bg-sage-mist/50"
            >
              {columns.map((col) => (
                <td key={col.key} className={cn('whitespace-nowrap px-3 py-3', alignClass(col.align))}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

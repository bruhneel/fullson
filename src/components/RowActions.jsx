import { Pencil, Trash2 } from 'lucide-react';

// Edit + delete icon buttons for a table row.
export default function RowActions({ onEdit, onDelete }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <button
        type="button"
        onClick={onEdit}
        aria-label="Edit"
        className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-sage-mist hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <Pencil size={15} />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete"
        className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}

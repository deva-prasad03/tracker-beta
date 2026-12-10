import { Pencil, Trash2 } from 'lucide-react';

export default function RowActions({ label, onEdit, onDelete }) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <button type="button" onClick={onEdit} className="btn-ghost !px-2" aria-label={`Edit ${label}`}>
        <Pencil className="h-4 w-4" />
      </button>
      <button type="button" onClick={onDelete} className="btn-ghost !px-2 hover:!text-rose-600" aria-label={`Delete ${label}`}>
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

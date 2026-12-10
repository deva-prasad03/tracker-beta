export default function FormActions({ onCancel, submitting, label = 'Save' }) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      {onCancel && (
        <button type="button" className="btn-ghost" onClick={onCancel} disabled={submitting}>Cancel</button>
      )}
      <button type="submit" className="btn-primary" disabled={submitting}>
        {submitting ? 'Saving…' : label}
      </button>
    </div>
  );
}

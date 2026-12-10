import { useState } from 'react';
import ProgressBar from '../ProgressBar.jsx';
import FormField from '../FormField.jsx';
import Alert from '../Alert.jsx';
import { formatCurrency } from '../../utils/format.js';
import { validateBudget } from '../../utils/validation.js';
import { saveSettings } from '../../services/settingsService.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function BudgetCard({ uid, budget, spent, currency, onSaved }) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const percent = budget > 0 ? Math.round((spent / budget) * 100) : 0;
  const overBudget = percent > 100;

  const startEditing = () => {
    setValue(budget ? String(budget) : '');
    setError('');
    setEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const found = validateBudget(value);
    if (found.monthlyBudget) {
      setError(found.monthlyBudget);
      return;
    }
    setSaving(true);
    try {
      await saveSettings(uid, { monthlyBudget: Number(value) || 0 });
      toast.success('Monthly budget saved');
      setEditing(false);
      onSaved();
    } catch (err) {
      console.error(err);
      setError('Could not save the budget. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Monthly budget</h2>
          <p className="mt-0.5 text-xs text-slate-500">Set a limit and track how much you've used</p>
        </div>
        {!editing && (
          <button type="button" className="btn-ghost !px-3 !py-1.5" onClick={startEditing}>
            {budget > 0 ? 'Edit' : 'Set budget'}
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSave} noValidate className="space-y-4">
          {error && <Alert>{error}</Alert>}
          <FormField
            id="budget"
            label={`Budget (${currency}, 0 to remove)`}
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError('');
            }}
            error={undefined}
          />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setEditing(false)} disabled={saving}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save budget'}</button>
          </div>
        </form>
      ) : budget > 0 ? (
        <>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-500">Used this month</span>
            <span className="font-medium">
              {formatCurrency(spent, currency)} of {formatCurrency(budget, currency)}
            </span>
          </div>
          <div className="mt-2">
            <ProgressBar value={percent} tone={overBudget ? 'rose' : 'indigo'} />
          </div>
          <p className="mt-2 text-xs text-slate-400">
            {percent}% used{overBudget ? ' · over budget' : ''}
          </p>
        </>
      ) : (
        <p className="text-sm text-slate-500">No monthly budget set yet.</p>
      )}
    </section>
  );
}

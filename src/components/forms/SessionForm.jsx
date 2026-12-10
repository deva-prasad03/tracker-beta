import FormField from '../FormField.jsx';
import FormActions from '../FormActions.jsx';
import Alert from '../Alert.jsx';
import useForm from '../../hooks/useForm.js';
import { validateSession } from '../../utils/validation.js';
import { toDateKey } from '../../utils/date.js';

function toInitialValues(record, subjects) {
  if (!record) {
    return {
      subjectId: subjects[0]?.id ?? '',
      topic: '',
      durationMinutes: '',
      date: toDateKey(new Date()),
      notes: '',
      completed: true,
    };
  }
  return {
    subjectId: record.subjectId ?? '',
    topic: record.topic ?? '',
    durationMinutes: String(record.durationMinutes),
    date: record.date,
    notes: record.notes ?? '',
    completed: Boolean(record.completed),
  };
}

export default function SessionForm({ record, subjects, onSubmit, onCancel }) {
  const form = useForm(toInitialValues(record, subjects), validateSession);
  const { values, errors, submitError, submitting, handleChange, handleSubmit } = form;

  if (!subjects.length) {
    return (
      <div className="space-y-4">
        <Alert>Create a subject first, then you can log sessions under it.</Alert>
        <div className="flex justify-end">
          <button type="button" className="btn-ghost" onClick={onCancel}>Close</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit((v) => onSubmit({
      subjectId: v.subjectId,
      topic: v.topic.trim(),
      durationMinutes: Math.round(Number(v.durationMinutes)),
      date: v.date,
      notes: v.notes.trim(),
      completed: v.completed,
    }))} noValidate className="space-y-4">
      {submitError && <Alert>{submitError}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField as="select" id="s-subject" name="subjectId" label="Subject" value={values.subjectId} onChange={handleChange} error={errors.subjectId}>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </FormField>
        <FormField id="s-topic" name="topic" label="Topic" placeholder="e.g. Integration by parts" value={values.topic} onChange={handleChange} error={errors.topic} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="s-duration"
          name="durationMinutes"
          type="number"
          inputMode="numeric"
          min="1"
          max="1440"
          label="Duration (minutes)"
          value={values.durationMinutes}
          onChange={handleChange}
          error={errors.durationMinutes}
        />
        <FormField id="s-date" name="date" type="date" label="Date" value={values.date} onChange={handleChange} error={errors.date} />
      </div>

      <FormField as="textarea" rows={3} id="s-notes" name="notes" label="Notes (optional)" value={values.notes} onChange={handleChange} error={errors.notes} />

      <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
        <input type="checkbox" name="completed" checked={values.completed} onChange={handleChange} className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
        Mark session as completed
      </label>

      <FormActions onCancel={onCancel} submitting={submitting} />
    </form>
  );
}

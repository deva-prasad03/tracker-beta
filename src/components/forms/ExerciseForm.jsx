import FormField from '../FormField.jsx';
import FormActions from '../FormActions.jsx';
import Alert from '../Alert.jsx';
import useForm from '../../hooks/useForm.js';
import { validateExercise } from '../../utils/validation.js';
import { EXERCISE_TYPES } from '../../utils/constants.js';
import { toDateKey } from '../../utils/date.js';

function toInitialValues(record) {
  if (!record) {
    return { name: '', type: EXERCISE_TYPES[0], durationMinutes: '', date: toDateKey(new Date()), notes: '' };
  }
  return {
    name: record.name ?? '',
    type: record.type ?? EXERCISE_TYPES[0],
    durationMinutes: String(record.durationMinutes),
    date: record.date,
    notes: record.notes ?? '',
  };
}

function toPayload(v) {
  return {
    name: v.name.trim(),
    type: v.type,
    durationMinutes: Math.round(Number(v.durationMinutes)),
    date: v.date,
    notes: v.notes.trim(),
  };
}

export default function ExerciseForm({ record, onSubmit, onCancel }) {
  const form = useForm(toInitialValues(record), validateExercise);
  const { values, errors, submitError, submitting, handleChange, handleSubmit } = form;

  return (
    <form onSubmit={handleSubmit((v) => onSubmit(toPayload(v)))} noValidate className="space-y-4">
      {submitError && <Alert>{submitError}</Alert>}

      <FormField id="ex-name" name="name" label="Exercise name" placeholder="e.g. Morning jog" value={values.name} onChange={handleChange} error={errors.name} />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField as="select" id="ex-type" name="type" label="Type" value={values.type} onChange={handleChange} error={errors.type}>
          {EXERCISE_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </FormField>
        <FormField
          id="ex-duration"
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
      </div>

      <FormField id="ex-date" name="date" type="date" label="Date" value={values.date} onChange={handleChange} error={errors.date} />

      <FormField as="textarea" rows={3} id="ex-notes" name="notes" label="Notes (optional)" value={values.notes} onChange={handleChange} error={errors.notes} />

      <FormActions onCancel={onCancel} submitting={submitting} />
    </form>
  );
}

import FormField from '../FormField.jsx';
import FormActions from '../FormActions.jsx';
import Alert from '../Alert.jsx';
import useForm from '../../hooks/useForm.js';
import { validateSubject } from '../../utils/validation.js';
import { SUBJECT_COLORS } from '../../utils/constants.js';

export default function SubjectForm({ record, onSubmit, onCancel }) {
  const form = useForm(
    { name: record?.name ?? '', color: record?.color ?? SUBJECT_COLORS[0] },
    validateSubject
  );
  const { values, errors, submitError, submitting, handleChange, setField, handleSubmit } = form;

  return (
    <form
      onSubmit={handleSubmit((v) => onSubmit({ name: v.name.trim(), color: v.color }))}
      noValidate
      className="space-y-5"
    >
      {submitError && <Alert>{submitError}</Alert>}

      <FormField id="subject-name" name="name" label="Subject name" placeholder="e.g. Mathematics" value={values.name} onChange={handleChange} error={errors.name} />

      <div>
        <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">Colour</p>
        <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Subject colour">
          {SUBJECT_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={values.color === color}
              aria-label={color}
              onClick={() => setField('color', color)}
              className={`h-8 w-8 rounded-full transition ${values.color === color ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-900' : ''}`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      <FormActions onCancel={onCancel} submitting={submitting} />
    </form>
  );
}

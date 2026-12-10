import FormField from '../FormField.jsx';
import FormActions from '../FormActions.jsx';
import Alert from '../Alert.jsx';
import useForm from '../../hooks/useForm.js';
import { validateTransaction } from '../../utils/validation.js';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS } from '../../utils/constants.js';
import { currencySymbol, round2 } from '../../utils/format.js';
import { toDateKey } from '../../utils/date.js';

function toInitialValues(record) {
  if (!record) {
    return {
      type: 'expense',
      amount: '',
      title: '',
      category: EXPENSE_CATEGORIES[0],
      date: toDateKey(new Date()),
      paymentMethod: 'UPI',
      description: '',
    };
  }
  return {
    type: record.type,
    amount: String(record.amount),
    title: record.title ?? '',
    category: record.category ?? '',
    date: record.date,
    paymentMethod: record.paymentMethod ?? 'UPI',
    description: record.description ?? '',
  };
}

function toPayload(v) {
  return {
    type: v.type,
    amount: round2(Number(v.amount)),
    title: v.title.trim(),
    category: v.category,
    date: v.date,
    paymentMethod: v.paymentMethod,
    description: v.description.trim(),
  };
}

export default function TransactionForm({ record, currency = 'INR', onSubmit, onCancel }) {
  const form = useForm(toInitialValues(record), validateTransaction);
  const { values, errors, submitError, submitting, handleChange, setField, handleSubmit } = form;
  const categories = values.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const setType = (type) => {
    setField('type', type);
    setField('category', type === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
  };

  return (
    <form onSubmit={handleSubmit((v) => onSubmit(toPayload(v)))} noValidate className="space-y-4">
      {submitError && <Alert>{submitError}</Alert>}

      <div role="group" aria-label="Transaction type" className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        {[
          ['expense', 'Expense'],
          ['income', 'Income'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={values.type === value}
            onClick={() => setType(value)}
            className={`rounded-lg py-2 text-sm font-medium transition ${
              values.type === value ? 'bg-white shadow-sm dark:bg-slate-700' : 'text-slate-500'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="tx-amount"
          name="amount"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          label={`Amount (${currencySymbol(currency)})`}
          value={values.amount}
          onChange={handleChange}
          error={errors.amount}
        />
        <FormField
          id="tx-date"
          name="date"
          type="date"
          label="Date"
          value={values.date}
          onChange={handleChange}
          error={errors.date}
        />
      </div>

      <FormField
        id="tx-title"
        name="title"
        label="Title"
        placeholder="e.g. Grocery run"
        value={values.title}
        onChange={handleChange}
        error={errors.title}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField as="select" id="tx-category" name="category" label="Category" value={values.category} onChange={handleChange} error={errors.category}>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </FormField>
        <FormField as="select" id="tx-payment" name="paymentMethod" label="Payment method" value={values.paymentMethod} onChange={handleChange}>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </FormField>
      </div>

      <FormField
        as="textarea"
        rows={3}
        id="tx-description"
        name="description"
        label="Description (optional)"
        value={values.description}
        onChange={handleChange}
        error={errors.description}
      />

      <FormActions onCancel={onCancel} submitting={submitting} />
    </form>
  );
}

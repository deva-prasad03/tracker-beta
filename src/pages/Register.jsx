import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FormField from '../components/FormField.jsx';
import Alert from '../components/Alert.jsx';
import { registerUser, getAuthErrorMessage } from '../services/authService.js';
import { validateRegister } from '../utils/validation.js';

const INITIAL = { name: '', email: '', password: '', confirm: '' };

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const validation = validateRegister(form);
    setErrors(validation);
    if (Object.keys(validation).length) return;

    setSubmitting(true);
    try {
      await registerUser(form);
      navigate('/', { replace: true });
    } catch (error) {
      setServerError(getAuthErrorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500">Your data stays private to your account.</p>
      </div>

      {serverError && <Alert>{serverError}</Alert>}

      <FormField id="name" name="name" label="Name" autoComplete="name" value={form.name} onChange={handleChange} error={errors.name} />
      <FormField id="email" name="email" type="email" label="Email" autoComplete="email" value={form.email} onChange={handleChange} error={errors.email} />
      <FormField id="password" name="password" type="password" label="Password" autoComplete="new-password" value={form.password} onChange={handleChange} error={errors.password} />
      <FormField id="confirm" name="confirm" type="password" label="Confirm password" autoComplete="new-password" value={form.confirm} onChange={handleChange} error={errors.confirm} />

      <button type="submit" disabled={submitting} className="btn-primary w-full">
        {submitting ? 'Creating account…' : 'Create account'}
      </button>

      <p className="text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
          Sign in
        </Link>
      </p>
    </form>
  );
}

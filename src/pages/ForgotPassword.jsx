import { useState } from 'react';
import { Link } from 'react-router-dom';
import FormField from '../components/FormField.jsx';
import Alert from '../components/Alert.jsx';
import { sendPasswordReset, getAuthErrorMessage } from '../services/authService.js';
import { validateEmailOnly } from '../utils/validation.js';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatus('');
    const validation = validateEmailOnly(email);
    if (validation.email) {
      setError(validation.email);
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      // Same message whether or not the account exists, to avoid revealing registered emails.
      setStatus('If an account exists for this email, a reset link has been sent. Check your inbox.');
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Reset password</h1>
        <p className="mt-1 text-sm text-slate-500">We'll email you a link to set a new password.</p>
      </div>

      {error && <Alert>{error}</Alert>}
      {status && <Alert type="success">{status}</Alert>}

      <FormField id="email" name="email" type="email" label="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />

      <button type="submit" disabled={submitting} className="btn-primary w-full">
        {submitting ? 'Sending…' : 'Send reset link'}
      </button>

      <p className="text-center text-sm text-slate-500">
        <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

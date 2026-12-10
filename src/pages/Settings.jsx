import { useState } from 'react';
import { LogOut } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import FormField from '../components/FormField.jsx';
import FormActions from '../components/FormActions.jsx';
import Alert from '../components/Alert.jsx';
import Spinner from '../components/Spinner.jsx';
import useForm from '../hooks/useForm.js';
import useUserData from '../hooks/useUserData.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getSettings, saveSettings } from '../services/settingsService.js';
import { logoutUser, updateDisplayName } from '../services/authService.js';
import { CURRENCIES } from '../utils/constants.js';
import { validateDisplayName, validatePreferences } from '../utils/validation.js';

const loadSettingsPage = async (uid) => ({ settings: await getSettings(uid) });

function ProfileCard({ user }) {
  const toast = useToast();
  const form = useForm({ name: user.displayName || '' }, ({ name }) => validateDisplayName(name));
  const { values, errors, submitError, submitting, handleChange, handleSubmit } = form;

  return (
    <section className="card">
      <h2 className="mb-4 font-semibold">Profile</h2>
      <form
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit(async (v) => {
          await updateDisplayName(user, v.name);
          toast.success('Profile updated');
        })}
      >
        {submitError && <Alert>{submitError}</Alert>}
        <FormField id="profile-name" name="name" label="Display name" value={values.name} onChange={handleChange} error={errors.name} />
        <div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Email</p>
          <p className="mt-1 text-sm text-slate-500">{user.email}</p>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </section>
  );
}

function PreferencesCard({ uid, settings, onSaved }) {
  const toast = useToast();
  const form = useForm(
    {
      currency: settings.currency,
      dailyStudyTarget: String(settings.dailyStudyTarget),
      dailyExerciseTarget: String(settings.dailyExerciseTarget),
      monthlyBudget: String(settings.monthlyBudget),
    },
    validatePreferences
  );
  const { values, errors, submitError, submitting, handleChange, handleSubmit } = form;

  return (
    <section className="card">
      <h2 className="mb-1 font-semibold">Preferences</h2>
      <p className="mb-4 text-xs text-slate-500">Targets and budget apply across your dashboard and trackers.</p>
      <form
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit(async (v) => {
          await saveSettings(uid, {
            currency: v.currency,
            dailyStudyTarget: Math.round(Number(v.dailyStudyTarget)),
            dailyExerciseTarget: Math.round(Number(v.dailyExerciseTarget)),
            monthlyBudget: Math.round(Number(v.monthlyBudget)),
          });
          toast.success('Preferences saved');
          onSaved();
        })}
      >
        {submitError && <Alert>{submitError}</Alert>}

        <FormField as="select" id="pref-currency" name="currency" label="Currency" value={values.currency} onChange={handleChange} error={errors.currency}>
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>{c.label}</option>
          ))}
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="pref-study"
            name="dailyStudyTarget"
            type="number"
            min="0"
            max="1440"
            inputMode="numeric"
            label="Daily study target (minutes)"
            value={values.dailyStudyTarget}
            onChange={handleChange}
            error={errors.dailyStudyTarget}
          />
          <FormField
            id="pref-exercise"
            name="dailyExerciseTarget"
            type="number"
            min="0"
            max="1440"
            inputMode="numeric"
            label="Daily exercise target (minutes)"
            value={values.dailyExerciseTarget}
            onChange={handleChange}
            error={errors.dailyExerciseTarget}
          />
        </div>

        <FormField
          id="pref-budget"
          name="monthlyBudget"
          type="number"
          min="0"
          step="1"
          inputMode="numeric"
          label="Monthly expense budget (0 for none)"
          value={values.monthlyBudget}
          onChange={handleChange}
          error={errors.monthlyBudget}
        />

        <FormActions submitting={submitting} label="Save preferences" />
      </form>
    </section>
  );
}

export default function Settings() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useUserData(loadSettingsPage);
  const [loggingOut, setLoggingOut] = useState(false);

  const header = <PageHeader title="Settings" subtitle="Profile, targets, budget and preferences" />;

  if (loading && !data) {
    return (
      <>
        {header}
        <Spinner label="Loading settings…" />
      </>
    );
  }

  if (error && !data) {
    return (
      <>
        {header}
        <div className="space-y-4">
          <Alert>{error}</Alert>
          <button type="button" onClick={reload} className="btn-primary">Try again</button>
        </div>
      </>
    );
  }

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logoutUser();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      {header}
      <div className="grid gap-4 lg:grid-cols-2">
        <ProfileCard user={user} />
        <PreferencesCard uid={user.uid} settings={data.settings} onSaved={reload} />
        <section className="card lg:col-span-2">
          <h2 className="mb-1 font-semibold">Account</h2>
          <p className="mb-4 text-xs text-slate-500">Signing out keeps your data safe. You can sign back in at any time.</p>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="btn-ghost text-rose-600 dark:text-rose-400"
          >
            <LogOut className="h-4 w-4" />
            {loggingOut ? 'Logging out…' : 'Log out'}
          </button>
        </section>
      </div>
    </>
  );
}

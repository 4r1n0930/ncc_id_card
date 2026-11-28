import { useState, type ChangeEvent, type FormEvent } from 'react';
import { BLOOD_GROUPS, RANKS } from '../../shared/cadet';
import { addCadet, getAccessCode } from '../lib/db';
import { checkFormPassword, isFormPasswordConfigured } from '../lib/formPassword';
import { toCadetModel } from '../models/cadet';
import { defaultCadetForm, type CadetFormData } from '../types/cadet';

function validate(data: CadetFormData) {
  const errors: Partial<Record<keyof CadetFormData, string>> = {};
  const required: (keyof CadetFormData)[] = [
    'unit', 'purposeOfIssue', 'rank', 'bloodGroup', 'name', 'regimentalNumber',
    'validFrom', 'validTill', 'fatherGuardianName', 'dateOfBirth', 'contactNo',
    'emergencyContact', 'residentialAddress', 'formPassword',
  ];
  for (const key of required) {
    const val = data[key];
    if (typeof val === 'string' && !val.trim()) errors[key] = 'Required';
  }
  if (data.contactNo && !/^\d{10}$/.test(data.contactNo)) errors.contactNo = 'Enter 10 digits';
  if (data.emergencyContact && !/^\d{10}$/.test(data.emergencyContact)) errors.emergencyContact = 'Enter 10 digits';
  if (data.validFrom && data.validTill && data.validTill < data.validFrom) errors.validTill = 'Must be after Valid From';
  if (!data.photograph) errors.photograph = 'Photograph is required';
  if (data.formPassword.trim()) {
    if (!isFormPasswordConfigured()) errors.formPassword = 'Form password is not configured';
    else if (!checkFormPassword(data.formPassword)) errors.formPassword = 'Incorrect password';
  }
  return errors;
}

export default function CadetForm({ onSaved }: { onSaved?: () => void | Promise<void> }) {
  const [data, setData] = useState<CadetFormData>(defaultCadetForm);
  const [errors, setErrors] = useState<Partial<Record<keyof CadetFormData, string>>>({});
  const [submitted, setSubmitted] = useState<CadetFormData | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const setField = (key: keyof CadetFormData) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const value = key === 'photograph'
        ? ((e.target as HTMLInputElement).files?.[0] ?? null)
        : e.target.value;
      setData((prev) => ({ ...prev, [key]: value }));
      setErrors((prev) => ({ ...prev, [key]: undefined }));
      setFeedback(null);
    };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const nextErrors = validate(data);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const model = toCadetModel(data);
      const result = await addCadet(model);
      if (!result.ok) {
        if (result.error.toLowerCase().includes('already exists')) {
          setErrors((prev) => ({ ...prev, regimentalNumber: result.error }));
        } else {
          setFeedback({ type: 'error', message: result.error });
        }
        return;
      }

      setSubmitted(data);
      await onSaved?.();
      try {
        const code = await getAccessCode(model.regimentalNumber);
        const { downloadCadetQrPdf } = await import('../lib/qrPdf');
        await downloadCadetQrPdf(model, code);
        setFeedback({ type: 'success', message: 'Cadet saved and encrypted QR PDF downloaded.' });
      } catch {
        setFeedback({ type: 'success', message: 'Cadet saved, but the QR PDF could not be generated.' });
      }
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Could not save cadet.',
      });
    } finally {
      setSaving(false);
    }
  };

  const onReset = () => {
    setData(defaultCadetForm);
    setErrors({});
    setSubmitted(null);
    setFeedback(null);
  };

  return (
    <div className="card">
      <header className="header">
        <h1>NCC Cadet Details Form</h1>
        <p>Capture cadet information based on the NCC identity card fields. All fields marked required must be filled before submission.</p>
      </header>

      <form className="form" onSubmit={onSubmit} noValidate>
        <section className="section">
          <h2>Identity / Unit</h2>
          <div className="grid">
            <Field label="Unit *" error={errors.unit} className="full">
              <input value={data.unit} onChange={setField('unit')} required />
            </Field>
            <Field label="Purpose of Issue *" error={errors.purposeOfIssue} className="full">
              <input value={data.purposeOfIssue} onChange={setField('purposeOfIssue')} required />
            </Field>
            <Field label="Rank *" error={errors.rank}>
              <select value={data.rank} onChange={setField('rank')} required>
                <option value="">Select rank</option>
                {RANKS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </Field>
            <Field label="Blood Group *" error={errors.bloodGroup}>
              <select value={data.bloodGroup} onChange={setField('bloodGroup')} required>
                <option value="">Select blood group</option>
                {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </Field>
            <Field label="Cadet Name *" error={errors.name} className="full">
              <input value={data.name} onChange={setField('name')} placeholder="Full name as on records" required />
            </Field>
            <Field label="Regimental Number *" error={errors.regimentalNumber} className="full">
              <input value={data.regimentalNumber} onChange={setField('regimentalNumber')} placeholder="e.g. MP2024SDIA3460188" required />
            </Field>
          </div>
        </section>

        <section className="section">
          <h2>Validity & Personal</h2>
          <div className="grid">
            <Field label="Valid From *" error={errors.validFrom}>
              <input type="date" value={data.validFrom} onChange={setField('validFrom')} required />
            </Field>
            <Field label="Valid Till *" error={errors.validTill}>
              <input type="date" value={data.validTill} onChange={setField('validTill')} required />
            </Field>
            <Field label="Father's / Guardian's Name *" error={errors.fatherGuardianName} className="full">
              <input value={data.fatherGuardianName} onChange={setField('fatherGuardianName')} required />
            </Field>
            <Field label="Date of Birth *" error={errors.dateOfBirth}>
              <input type="date" value={data.dateOfBirth} onChange={setField('dateOfBirth')} required />
            </Field>
            <Field label="Photograph *" error={errors.photograph} hint="JPG/PNG, used for identity card.">
              <input type="file" accept="image/*" onChange={setField('photograph')} required />
            </Field>
          </div>
        </section>

        <section className="section">
          <h2>Contact & Address</h2>
          <div className="grid">
            <Field label="Contact No. *" error={errors.contactNo}>
              <input value={data.contactNo} onChange={setField('contactNo')} inputMode="numeric" maxLength={10} placeholder="10-digit mobile number" required />
            </Field>
            <Field label="Emergency Contact *" error={errors.emergencyContact}>
              <input value={data.emergencyContact} onChange={setField('emergencyContact')} inputMode="numeric" maxLength={10} placeholder="10-digit emergency number" required />
            </Field>
            <Field label="Residential Address *" error={errors.residentialAddress} className="full">
              <textarea value={data.residentialAddress} onChange={setField('residentialAddress')} placeholder="Full residential address" required />
            </Field>
          </div>
        </section>

        <section className="section">
          <h2>Authorization</h2>
          <div className="grid">
            <Field label="Form Password *" error={errors.formPassword} hint="Required to submit cadet details.">
              <input
                type="password"
                value={data.formPassword}
                onChange={setField('formPassword')}
                autoComplete="off"
                placeholder="Enter form password"
                required
              />
            </Field>
          </div>
        </section>

        <div className="actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Cadet Details'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onReset} disabled={saving}>Reset</button>
        </div>

        {feedback && <div className={`alert alert-${feedback.type}`}>{feedback.message}</div>}
      </form>

      {submitted && (
        <div className="preview" aria-live="polite">
          <h2>Captured Details</h2>
          <pre>{JSON.stringify({ ...submitted, formPassword: '[redacted]', photograph: submitted.photograph?.name ?? null }, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}

function Field({ label, error, hint, className, children }: {
  label: string; error?: string; hint?: string; className?: string; children: React.ReactNode;
}) {
  return (
    <div className={`field ${className ?? ''}`.trim()}>
      <label>{label}</label>
      {children}
      {hint && !error && <div className="hint">{hint}</div>}
      {error && <div className="error">{error}</div>}
    </div>
  );
}

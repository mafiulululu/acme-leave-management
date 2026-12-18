'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, Loader2, Save } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { api, ApiError } from '@/lib/api';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { SOURCE_LABEL, type LeadSource, type Salesperson } from '@/lib/types';

interface FormState {
  customerName: string;
  phone: string;
  source: LeadSource;
  note: string;
  expectedAmount: string;
  assignedToId: string;
}

const EMPTY: FormState = {
  customerName: '',
  phone: '',
  source: 'PHONE',
  note: '',
  expectedAmount: '',
  assignedToId: '',
};

/**
 * Record a lead — FR-01.
 *
 * The form validates as the user leaves a field and again on submit, so the
 * error they see is the one the API would have given, not a guess. The API
 * remains the authority: a duplicate phone is refused there and the message is
 * shown against the phone field.
 */
export default function NewLeadPage() {
  const router = useRouter();
  const { actor } = useSession();
  const toast = useToast();

  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [salespeople, setSalespeople] = useState<readonly Salesperson[]>([]);

  // The owner may assign to anyone; a salesperson's lead is always theirs, so
  // the control is not shown to them at all.
  useEffect(() => {
    if (actor?.role !== 'OWNER') {
      return;
    }
    void api
      .salespeople()
      .then((people) => {
        setSalespeople(people);
        setForm((current) => ({ ...current, assignedToId: current.assignedToId || actor.id }));
      })
      .catch(() => undefined);
  }, [actor]);

  function update<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  }

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {};

    if (form.customerName.trim().length < 2) {
      next.customerName = 'Enter the customer name.';
    }
    if (form.phone.trim() === '') {
      next.phone = 'Enter the phone number.';
    }
    const amount = Number(form.expectedAmount);
    if (form.expectedAmount.trim() === '' || !Number.isInteger(amount) || amount <= 0) {
      next.expectedAmount = 'Enter the expected amount in whole taka.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createLead({
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        source: form.source,
        note: form.note.trim(),
        expectedAmount: Number(form.expectedAmount),
        ...(form.assignedToId === '' ? {} : { assignedToId: form.assignedToId }),
      });
      toast.push('success', `${created.customerName} is in the pipeline.`);
      router.push(`/leads/${created.id}`);
    } catch (caught) {
      if (caught instanceof ApiError) {
        if (caught.field !== undefined) {
          setErrors((current) => ({ ...current, [caught.field as keyof FormState]: caught.message }));
        } else {
          setFormError(caught.message);
        }
      } else {
        setFormError('Could not reach the server. Check that the API is running.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell>
      <div className="page" style={{ maxWidth: 820 }}>
        <Link href="/leads" className="btn btn-ghost btn-sm" style={{ marginBottom: 'var(--space-4)' }}>
          <ArrowLeft size={15} aria-hidden />
          Back to leads
        </Link>

        <div className="page-head">
          <div>
            <p className="eyebrow">New enquiry</p>
            <h1 className="display page-title">Record a lead</h1>
            <p className="page-subtitle">
              Every new lead starts in <strong>New</strong> and gets one salesperson, so two
              people never call the same customer.
            </p>
          </div>
        </div>

        <form className="card card-pad" onSubmit={handleSubmit} noValidate>
          {formError !== null && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: 'var(--space-5)' }}>
              <AlertCircle size={17} aria-hidden style={{ flex: 'none', marginTop: 1 }} />
              <span>{formError}</span>
            </div>
          )}

          <div className="form-grid">
            <div className="field">
              <label className="label" htmlFor="customerName">
                Customer name
              </label>
              <input
                id="customerName"
                className={`input ${errors.customerName !== undefined ? 'input-error' : ''}`}
                value={form.customerName}
                onChange={(event) => update('customerName', event.target.value)}
                placeholder="Rina Islam"
                autoFocus
              />
              {errors.customerName !== undefined && (
                <span className="field-error">{errors.customerName}</span>
              )}
            </div>

            <div className="field">
              <label className="label" htmlFor="phone">
                Phone number
              </label>
              <input
                id="phone"
                className={`input ${errors.phone !== undefined ? 'input-error' : ''}`}
                value={form.phone}
                onChange={(event) => update('phone', event.target.value)}
                placeholder="01711000000"
                inputMode="tel"
              />
              {errors.phone !== undefined ? (
                <span className="field-error">{errors.phone}</span>
              ) : (
                <span className="hint">
                  Any format works — 01711-000000 and +8801711000000 are the same number.
                </span>
              )}
            </div>

            <div className="field">
              <label className="label" htmlFor="source">
                Where it came from
              </label>
              <select
                id="source"
                className="select"
                value={form.source}
                onChange={(event) => update('source', event.target.value as LeadSource)}
              >
                {(Object.keys(SOURCE_LABEL) as LeadSource[]).map((value) => (
                  <option key={value} value={value}>
                    {SOURCE_LABEL[value]}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="label" htmlFor="expectedAmount">
                Expected amount (BDT)
              </label>
              <input
                id="expectedAmount"
                className={`input ${errors.expectedAmount !== undefined ? 'input-error' : ''}`}
                value={form.expectedAmount}
                onChange={(event) => update('expectedAmount', event.target.value)}
                placeholder="50000"
                inputMode="numeric"
              />
              {errors.expectedAmount !== undefined ? (
                <span className="field-error">{errors.expectedAmount}</span>
              ) : (
                <span className="hint">Whole taka, for example 50000 for ৳50,000.</span>
              )}
            </div>

            {actor?.role === 'OWNER' && salespeople.length > 0 && (
              <div className="field form-span">
                <label className="label" htmlFor="assignedToId">
                  Assigned salesperson
                </label>
                <select
                  id="assignedToId"
                  className="select"
                  value={form.assignedToId}
                  onChange={(event) => update('assignedToId', event.target.value)}
                >
                  {salespeople.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                      {person.role === 'OWNER' ? ' (Owner)' : ''}
                    </option>
                  ))}
                </select>
                <span className="hint">Exactly one person is responsible for this lead.</span>
              </div>
            )}

            <div className="field form-span">
              <label className="label" htmlFor="note">
                Note
              </label>
              <textarea
                id="note"
                className="textarea"
                value={form.note}
                onChange={(event) => update('note', event.target.value)}
                placeholder="Wedding on 20 February. Wants a full stage arrangement."
              />
              <span className="hint">What they asked for, and when they need it.</span>
            </div>
          </div>

          <div className="form-actions">
            <Link href="/leads" className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" aria-hidden />
                  Saving…
                </>
              ) : (
                <>
                  <Save size={16} aria-hidden />
                  Save lead
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}

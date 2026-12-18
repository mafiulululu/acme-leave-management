'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, Loader2, Save } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { api, ApiError } from '@/lib/api';
import { useSession } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { SOURCE_LABEL, type LeadSource, type Salesperson } from '@/lib/types';

/**
 * Edit a lead's details.
 *
 * The stage is not editable here — a pipeline move is its own action with its
 * own rules, and mixing the two would let a form do something the pipeline
 * forbids.
 */
export default function EditLeadPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { actor } = useSession();
  const toast = useToast();
  const id = params.id;

  const [form, setForm] = useState({
    customerName: '',
    phone: '',
    source: 'PHONE' as LeadSource,
    note: '',
    expectedAmount: '',
    assignedToId: '',
  });
  const [salespeople, setSalespeople] = useState<readonly Salesperson[]>([]);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .getLead(id)
      .then((lead) => {
        if (cancelled) {
          return;
        }
        setForm({
          customerName: lead.customerName,
          phone: lead.phone,
          source: lead.source,
          note: lead.note,
          expectedAmount: String(lead.expectedAmount),
          assignedToId: lead.assignedTo.id,
        });
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setFormError(caught instanceof ApiError ? caught.message : 'Could not load this lead.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (actor?.role !== 'OWNER') {
      return;
    }
    void api
      .salespeople()
      .then(setSalespeople)
      .catch(() => undefined);
  }, [actor?.role]);

  function update<K extends keyof typeof form>(field: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);

    const next: Partial<Record<string, string>> = {};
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
    if (Object.keys(next).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const updated = await api.updateLead(id, {
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        source: form.source,
        note: form.note.trim(),
        expectedAmount: amount,
        ...(actor?.role === 'OWNER' && form.assignedToId !== ''
          ? { assignedToId: form.assignedToId }
          : {}),
      });
      toast.push('success', `${updated.customerName} updated.`);
      router.push(`/leads/${id}`);
    } catch (caught) {
      if (caught instanceof ApiError && caught.field !== undefined) {
        setErrors((current) => ({ ...current, [caught.field as string]: caught.message }));
      } else {
        setFormError(
          caught instanceof ApiError ? caught.message : 'Could not save the changes.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell>
      <div className="page" style={{ maxWidth: 820 }}>
        <Link
          href={`/leads/${id}`}
          className="btn btn-ghost btn-sm"
          style={{ marginBottom: 'var(--space-4)' }}
        >
          <ArrowLeft size={15} aria-hidden />
          Back to lead
        </Link>

        <div className="page-head">
          <div>
            <p className="eyebrow">Edit</p>
            <h1 className="display page-title">Lead details</h1>
            <p className="page-subtitle">
              Correcting a detail does not move the lead along the pipeline — use the stage
              buttons on the lead page for that.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="card card-pad stack" style={{ gap: 'var(--space-4)' }}>
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="skeleton" style={{ height: 44 }} />
            ))}
          </div>
        ) : (
          <form className="card card-pad" onSubmit={handleSubmit} noValidate>
            {formError !== null && (
              <div
                className="alert alert-error"
                role="alert"
                style={{ marginBottom: 'var(--space-5)' }}
              >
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
                  inputMode="tel"
                />
                {errors.phone !== undefined && <span className="field-error">{errors.phone}</span>}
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
                  inputMode="numeric"
                />
                {errors.expectedAmount !== undefined && (
                  <span className="field-error">{errors.expectedAmount}</span>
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
                  <span className="hint">Only the owner can hand a lead to someone else.</span>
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
                />
              </div>
            </div>

            <div className="form-actions">
              <Link href={`/leads/${id}`} className="btn btn-secondary">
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
                    Save changes
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}

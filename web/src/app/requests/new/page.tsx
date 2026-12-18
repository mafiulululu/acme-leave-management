'use client';

import type { JSX } from 'react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Notice } from '@/components/Notice';
import { YearSplits } from '@/components/YearSplits';
import { RequireSession } from '@/components/RequireSession';
import { listLeaveTypes, previewLeaveRequest, submitLeaveRequest } from '@/lib/api/endpoints';
import type { LeaveRequestPreview, LeaveType } from '@/lib/api/types';
import { describeError } from '@/lib/errors';
import { formatDays, todayInDhaka } from '@/lib/format';
import { useApi } from '@/lib/use-api';

/**
 * New leave request — the preview and the submission on one page.
 *
 * The two calls are different approved shapes and they stay different here:
 *
 *   - `POST /api/leave-requests/preview` takes the three fields the figures
 *     need and **no `reason`** — a body carrying one is refused with 422. It
 *     creates nothing, and it refuses on neither an overlap nor an insufficient
 *     balance: it reports, and `projected` may be negative on purpose.
 *   - `POST /api/leave-requests` takes all four fields. A refusal there is a
 *     409 whose `code` says which of the two rules refused it, and it writes
 *     nothing at all.
 *
 * The working-day count is the server's. The browser never computes it, and the
 * preview is fired on the dates rather than derived here, so the figures the
 * employee sees before submitting are the figures the submission produces.
 */
export default function NewRequestPage(): JSX.Element {
  const router = useRouter();
  const today = todayInDhaka();

  const { data: leaveTypes, error: typesError } = useApi(
    (signal) => listLeaveTypes(signal),
    [],
  );

  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [reason, setReason] = useState('');

  const [preview, setPreview] = useState<LeaveRequestPreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedType: LeaveType | undefined = leaveTypes?.find((type) => type.id === leaveTypeId);

  // The preview is fired on the three fields it needs, debounced so a date
  // being typed does not issue a call per keystroke.
  const previewTicket = useRef(0);
  const runPreview = useCallback(async () => {
    if (leaveTypeId === '' || startDate === '' || endDate === '') {
      setPreview(null);
      setPreviewError(null);
      return;
    }
    const ticket = ++previewTicket.current;
    setPreviewBusy(true);
    setPreviewError(null);
    try {
      const result = await previewLeaveRequest({ leaveTypeId, startDate, endDate });
      if (ticket === previewTicket.current) {
        setPreview(result);
      }
    } catch (cause) {
      if (ticket === previewTicket.current) {
        setPreview(null);
        setPreviewError(describeError(cause));
      }
    } finally {
      if (ticket === previewTicket.current) {
        setPreviewBusy(false);
      }
    }
  }, [leaveTypeId, startDate, endDate]);

  useEffect(() => {
    const timer = setTimeout(() => void runPreview(), 350);
    return () => clearTimeout(timer);
  }, [runPreview]);

  // The three fixed types arrive once; the first one is preselected so the
  // form is submittable without an extra click.
  useEffect(() => {
    if (leaveTypeId === '' && leaveTypes !== null && leaveTypes.length > 0) {
      setLeaveTypeId(leaveTypes[0].id);
    }
  }, [leaveTypes, leaveTypeId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      const created = await submitLeaveRequest({ leaveTypeId, startDate, endDate, reason });
      router.push(`/requests/${created.id}`);
    } catch (cause) {
      setSubmitError(describeError(cause));
      setSubmitting(false);
    }
  }

  return (
    <RequireSession roles={['EMPLOYEE', 'MANAGER']}>
      <h1 className="page-title">New leave request</h1>
      <p className="page-subtitle">
        Working days are counted by the server, excluding weekends. Nothing is reserved until a
        manager approves the request.
      </p>

      <Notice kind="error" testId="field-error">
        {typesError}
      </Notice>

      <form
        className="card stack"
        data-testid="employee-apply-form"
        onSubmit={(event) => void handleSubmit(event)}
      >
        <label className="field">
          <span className="field-label">Leave type</span>
          <select
            className="input"
            data-testid="employee-leave-type-select"
            value={leaveTypeId}
            required
            disabled={leaveTypes === null}
            onChange={(event) => setLeaveTypeId(event.target.value)}
          >
            {leaveTypes === null && <option value="">Loading…</option>}
            {leaveTypes?.map((type) => (
              <option key={type.id} value={type.id}>
                {type.nameEn} — {type.nameBn}
              </option>
            ))}
          </select>
        </label>

        <div className="row">
          <label className="field">
            <span className="field-label">From</span>
            <input
              className="input"
              type="date"
              required
              data-testid="employee-start-date-input"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </label>

          <label className="field">
            <span className="field-label">To</span>
            <input
              className="input"
              type="date"
              required
              data-testid="employee-end-date-input"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">Reason</span>
          <textarea
            className="input"
            required
            data-testid="employee-reason-input"
            value={reason}
            placeholder="Why you are taking this leave"
            onChange={(event) => setReason(event.target.value)}
          />
        </label>

        <div className="button-group">
          <button
            type="submit"
            className="button"
            data-testid="employee-submit-button"
            disabled={submitting || leaveTypeId === ''}
          >
            {submitting ? 'Submitting…' : 'Submit request'}
          </button>
          <button
            type="button"
            className="button button-quiet"
            data-testid="employee-cancel-button"
            onClick={() => router.push('/requests')}
            disabled={submitting}
          >
            Cancel
          </button>
        </div>

        <Notice kind="error" testId="field-error">
          {submitError}
        </Notice>
      </form>

      <section className="card">
        <h2 className="card-title">Before you submit</h2>

        {previewBusy && <p className="muted">Calculating…</p>}
        <Notice kind="error">{previewError}</Notice>

        {!previewBusy && previewError === null && preview === null && (
          <p className="muted">Choose a leave type and a date range to see the figures.</p>
        )}

        {preview !== null && (
          <div className="stack">
            <p>
              <strong>{formatDays(preview.workingDays)}</strong> over the range.
            </p>
            <YearSplits
              yearSplits={preview.yearSplits}
              balances={preview.balances}
              leaveTypeCode={selectedType?.nameEn ?? ''}
            />
            <p className="muted">
              A negative figure shows what the balance would be. The server refuses a request it
              cannot cover in every year it touches.
            </p>
          </div>
        )}
      </section>
    </RequireSession>
  );
}

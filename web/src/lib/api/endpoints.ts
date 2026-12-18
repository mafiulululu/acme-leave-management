import { request } from './client';
import type {
  ApprovalInput,
  LeaveBalanceView,
  LeaveRequestDetail,
  LeaveRequestPreview,
  LeaveRequestSummary,
  LeaveType,
  Locale,
  Paged,
  PagedQuery,
  PreviewLeaveRequest,
  RejectionInput,
  SignInRequest,
  SignInResponse,
  SubmitLeaveRequest,
  TeamRequestDetail,
  TeamRequestSummary,
} from './types';

/**
 * One function per endpoint of `api/openapi.yaml`, and no function for an
 * endpoint that does not exist.
 *
 * The path strings are the document's own, including the `/api` prefix — the
 * base path is carried by every path rather than by the server URL, so each
 * string here reads exactly as the SRS writes it.
 */

/* ------------------------------------------------------------------ U-3 */

/** `POST /api/auth/login` — 200. The only route that takes no credential. */
export function signIn(credentials: SignInRequest): Promise<SignInResponse> {
  return request<SignInResponse>('/api/auth/login', { method: 'POST', body: credentials });
}

/** `POST /api/auth/logout` — 204, no body. It clears the cookie and revokes nothing. */
export function signOut(): Promise<void> {
  return request<void>('/api/auth/logout', { method: 'POST' });
}

/** `GET /api/leave-types` — 200, exactly three rows. */
export function listLeaveTypes(signal?: AbortSignal): Promise<LeaveType[]> {
  return request<LeaveType[]>('/api/leave-types', { signal });
}

/* ------------------------------------------------------------------ U-4 */

/** `GET /api/leave-requests` — 200, the caller's own requests, paged. */
export function listOwnLeaveRequests(
  query: PagedQuery = {},
  signal?: AbortSignal,
): Promise<Paged<LeaveRequestSummary>> {
  return request<Paged<LeaveRequestSummary>>('/api/leave-requests', {
    query: { ...query },
    signal,
  });
}

/** `POST /api/leave-requests` — 201, the created request with its year splits. */
export function submitLeaveRequest(draft: SubmitLeaveRequest): Promise<LeaveRequestDetail> {
  return request<LeaveRequestDetail>('/api/leave-requests', { method: 'POST', body: draft });
}

/** `POST /api/leave-requests/preview` — 200. It creates nothing. */
export function previewLeaveRequest(draft: PreviewLeaveRequest): Promise<LeaveRequestPreview> {
  return request<LeaveRequestPreview>('/api/leave-requests/preview', {
    method: 'POST',
    body: draft,
  });
}

/** `GET /api/leave-requests/{id}` — 200, one own request. */
export function getOwnLeaveRequest(
  id: string,
  signal?: AbortSignal,
): Promise<LeaveRequestDetail> {
  return request<LeaveRequestDetail>(`/api/leave-requests/${id}`, { signal });
}

/** `POST /api/leave-requests/{id}/cancel` — 200, the cancelled request. */
export function cancelOwnLeaveRequest(id: string): Promise<LeaveRequestDetail> {
  return request<LeaveRequestDetail>(`/api/leave-requests/${id}/cancel`, { method: 'POST' });
}

/** `GET /api/balances` — 200, the caller's own balances, paged. */
export function listOwnBalances(
  query: PagedQuery = {},
  signal?: AbortSignal,
): Promise<Paged<LeaveBalanceView>> {
  return request<Paged<LeaveBalanceView>>('/api/balances', { query: { ...query }, signal });
}

/* ------------------------------------------------------------------ U-5 */

/** `GET /api/manager/leave-requests` — 200, the team's requests, pending first. */
export function listTeamLeaveRequests(
  query: PagedQuery = {},
  signal?: AbortSignal,
): Promise<Paged<TeamRequestSummary>> {
  return request<Paged<TeamRequestSummary>>('/api/manager/leave-requests', {
    query: { ...query },
    signal,
  });
}

/** `GET /api/manager/leave-requests/{id}` — 200, the decision view. */
export function getTeamLeaveRequest(
  id: string,
  signal?: AbortSignal,
): Promise<TeamRequestDetail> {
  return request<TeamRequestDetail>(`/api/manager/leave-requests/${id}`, { signal });
}

/** `POST /api/manager/leave-requests/{id}/approve` — 200, the balance deducted. */
export function approveLeaveRequest(
  id: string,
  input: ApprovalInput = {},
): Promise<TeamRequestDetail> {
  return request<TeamRequestDetail>(`/api/manager/leave-requests/${id}/approve`, {
    method: 'POST',
    body: input,
  });
}

/** `POST /api/manager/leave-requests/{id}/reject` — 200, the comment recorded. */
export function rejectLeaveRequest(
  id: string,
  input: RejectionInput,
): Promise<TeamRequestDetail> {
  return request<TeamRequestDetail>(`/api/manager/leave-requests/${id}/reject`, {
    method: 'POST',
    body: input,
  });
}

/* ------------------------------------------------------------------ U-6 */

/** `GET /api/hr/leave-requests` — 200, every employee's records, filterable. */
export function listAllLeaveRequests(
  query: PagedQuery = {},
  signal?: AbortSignal,
): Promise<Paged<LeaveRequestSummary>> {
  return request<Paged<LeaveRequestSummary>>('/api/hr/leave-requests', {
    query: { ...query },
    signal,
  });
}

/** `GET /api/hr/leave-requests/{id}` — 200. It returns `LeaveRequestDetail`. */
export function getAnyLeaveRequest(
  id: string,
  signal?: AbortSignal,
): Promise<LeaveRequestDetail> {
  return request<LeaveRequestDetail>(`/api/hr/leave-requests/${id}`, { signal });
}

/** `GET /api/hr/balances` — 200, every employee's balances, filterable. */
export function listAllBalances(
  query: PagedQuery = {},
  signal?: AbortSignal,
): Promise<Paged<LeaveBalanceView>> {
  return request<Paged<LeaveBalanceView>>('/api/hr/balances', { query: { ...query }, signal });
}

/* ------------------------------------------------------------------ U-7 */

/**
 * `GET /api/leave-requests/{id}/letter` — 200, the approval letter as a PDF.
 *
 * The only route in the system that answers a non-JSON body, so it is the only
 * call that asks for a blob. Owner only; an HR officer has no letter endpoint.
 */
export function downloadApprovalLetter(id: string, locale: Locale = 'en'): Promise<Blob> {
  return request<Blob>(`/api/leave-requests/${id}/letter`, {
    accept: 'blob',
    query: { locale },
  });
}

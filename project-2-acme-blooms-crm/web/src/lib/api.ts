/**
 * The one place the browser talks to the API.
 *
 * Every call goes through `request`, so credentials, error shape and the base
 * URL are handled once. `credentials: 'include'` is what carries the HttpOnly
 * session cookie the API sets at sign-in.
 */

import type {
  Actor,
  HistoryEntry,
  Lead,
  LeadList,
  LeadSource,
  LeadStatus,
  PipelineSummary,
  Salesperson,
} from './types';

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '') ?? 'http://localhost:3001';

/** The error every failed call throws — the API's own message, never a generic one. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly field?: string;

  constructor(message: string, status: number, code: string, field?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.field = field;
  }
}

interface ErrorBody {
  readonly message?: string;
  readonly code?: string;
  readonly field?: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}/api${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const body = text === '' ? null : (JSON.parse(text) as unknown);

  if (!response.ok) {
    const error = (body ?? {}) as ErrorBody;
    throw new ApiError(
      error.message ?? 'Something went wrong. Please try again.',
      response.status,
      error.code ?? 'ERROR',
      error.field,
    );
  }

  return body as T;
}

export interface CreateLeadInput {
  readonly customerName: string;
  readonly phone: string;
  readonly source: LeadSource;
  readonly note?: string;
  readonly expectedAmount: number;
  readonly assignedToId?: string;
}

export interface UpdateLeadInput {
  readonly customerName?: string;
  readonly phone?: string;
  readonly source?: LeadSource;
  readonly note?: string;
  readonly expectedAmount?: number;
  readonly assignedToId?: string;
}

export interface ListLeadsQuery {
  readonly search?: string;
  readonly status?: LeadStatus | '';
  readonly source?: LeadSource | '';
  readonly assignedToId?: string;
  readonly waiting?: boolean;
  readonly page?: number;
  readonly limit?: number;
}

export const api = {
  // --- Auth ---
  signIn: (email: string, password: string) =>
    request<{ token: string; expiresAt: string; user: Actor }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  signOut: () => request<void>('/auth/logout', { method: 'POST' }),
  me: () => request<Actor>('/auth/me'),

  // --- Leads ---
  listLeads: (query: ListLeadsQuery = {}) => {
    const params = new URLSearchParams();
    if (query.search) params.set('search', query.search);
    if (query.status) params.set('status', query.status);
    if (query.source) params.set('source', query.source);
    if (query.assignedToId) params.set('assignedToId', query.assignedToId);
    if (query.waiting) params.set('waiting', 'true');
    if (query.page) params.set('page', String(query.page));
    if (query.limit) params.set('limit', String(query.limit));
    const suffix = params.toString();
    return request<LeadList>(`/leads${suffix === '' ? '' : `?${suffix}`}`);
  },
  getLead: (id: string) => request<Lead>(`/leads/${id}`),
  createLead: (input: CreateLeadInput) =>
    request<Lead>('/leads', { method: 'POST', body: JSON.stringify(input) }),
  updateLead: (id: string, input: UpdateLeadInput) =>
    request<Lead>(`/leads/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),
  changeStatus: (id: string, status: LeadStatus, lostReason?: string) =>
    request<Lead>(`/leads/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, ...(lostReason === undefined ? {} : { lostReason }) }),
    }),
  leadHistory: (id: string) => request<readonly HistoryEntry[]>(`/leads/${id}/history`),

  // --- Dashboard ---
  pipeline: () => request<PipelineSummary>('/dashboard/pipeline'),
  salespeople: () => request<readonly Salesperson[]>('/dashboard/salespeople'),
};

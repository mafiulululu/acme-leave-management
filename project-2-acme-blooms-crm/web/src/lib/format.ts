/** Presentation helpers. No data fetching, no state. */

import type { LeadSource, LeadStatus } from './types';

/**
 * Taka the way the shop writes it: `৳1,40,000` — two digits after the first
 * three, which is the grouping used across the Indian subcontinent.
 */
export function formatBdt(amount: number): string {
  const digits = Math.trunc(Math.abs(amount)).toString();
  const sign = amount < 0 ? '-' : '';
  if (digits.length <= 3) {
    return `৳${sign}${digits}`;
  }
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `৳${sign}${rest},${lastThree}`;
}

/** A compact form for tight spaces — `৳1.4L` reads better on a small card. */
export function formatBdtCompact(amount: number): string {
  if (amount >= 100_000) {
    return `৳${(amount / 100_000).toFixed(amount % 100_000 === 0 ? 0 : 1)}L`;
  }
  if (amount >= 1_000) {
    return `৳${(amount / 1_000).toFixed(amount % 1_000 === 0 ? 0 : 1)}k`;
  }
  return formatBdt(amount);
}

/** `3 Dec 2026` — the day a lead came in. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** `3 Dec, 11:20` — the moment a status changed, as the question paper writes it. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  const day = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${day}, ${time}`;
}

/** `today`, `yesterday`, `3 days ago`, `2 weeks ago`. */
export function formatRelative(iso: string, now: Date = new Date()): string {
  const days = Math.floor((now.getTime() - new Date(iso).getTime()) / (24 * 60 * 60 * 1000));
  if (days <= 0) {
    return 'today';
  }
  if (days === 1) {
    return 'yesterday';
  }
  if (days < 7) {
    return `${days} days ago`;
  }
  const weeks = Math.floor(days / 7);
  if (weeks === 1) {
    return '1 week ago';
  }
  if (weeks < 5) {
    return `${weeks} weeks ago`;
  }
  const months = Math.floor(days / 30);
  return months <= 1 ? '1 month ago' : `${months} months ago`;
}

/** The CSS modifier for a stage badge. */
export function statusClass(status: LeadStatus): string {
  return `badge badge-${status.toLowerCase()}`;
}

export function sourceLabel(source: LeadSource): string {
  switch (source) {
    case 'PHONE':
      return 'Phone';
    case 'FACEBOOK':
      return 'Facebook';
    case 'WEBSITE':
      return 'Website';
  }
}

/** A phone number spaced for reading: `01711 000000`. */
export function displayPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const local = digits.startsWith('880') ? `0${digits.slice(3)}` : digits;
  if (local.length === 11) {
    return `${local.slice(0, 5)} ${local.slice(5)}`;
  }
  return phone;
}

/** First letters of a name, for an avatar. */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

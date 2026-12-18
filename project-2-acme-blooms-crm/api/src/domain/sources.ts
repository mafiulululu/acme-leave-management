/** The three places an enquiry can come from — FR-01. */

export const LeadSource = {
  PHONE: 'PHONE',
  FACEBOOK: 'FACEBOOK',
  WEBSITE: 'WEBSITE',
} as const;

export type LeadSource = (typeof LeadSource)[keyof typeof LeadSource];

export const LEAD_SOURCES: readonly LeadSource[] = [
  LeadSource.PHONE,
  LeadSource.FACEBOOK,
  LeadSource.WEBSITE,
];

export const SOURCE_LABELS: Readonly<Record<LeadSource, string>> = {
  [LeadSource.PHONE]: 'Phone',
  [LeadSource.FACEBOOK]: 'Facebook',
  [LeadSource.WEBSITE]: 'Website',
};

export function isLeadSource(value: string): value is LeadSource {
  return (LEAD_SOURCES as readonly string[]).includes(value);
}

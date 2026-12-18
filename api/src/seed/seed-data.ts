import { Locale, Role } from '../persistence/enums';

/**
 * The seed's fixed shapes — `aidlc-docs/construction/u-1-foundations-and-data-access/
 * functional-design/business-logic-model.md` §7 (the seed shapes) ·
 * `domain-entities.md` §1.
 *
 * Every value here is a seed value. The literal leave-type codes and the demo
 * employee names are not fixed by any approved source (§7.4); the three leave
 * types, the one HR officer, the eight managers, the single top manager, the
 * manager tree, the opening balance values (Annual 10, Sick 10, Casual 5) and
 * the `en`/`bn` template set are.
 */

export type SeedPasswordKind = 'hrOfficer' | 'manager' | 'employee' | 'demo';

/**
 * The three demo accounts' shared password — published in the README under
 * "Demo Login Credentials", so it is deliberately not a secret. It is still
 * hashed through the same `hash()` as every other seed password before insert;
 * no plaintext password is ever stored.
 */
export const SEED_DEMO_PASSWORD = '12345678';

export interface SeedLeaveType {
  readonly code: string;
  readonly nameEn: string;
  readonly nameBn: string;
  /** D-P1-07 — illustrative demo values, not confirmed HR policy. */
  readonly openingDays: number;
}

export const SEED_LEAVE_TYPES: readonly SeedLeaveType[] = [
  { code: 'ANNUAL', nameEn: 'Annual Leave', nameBn: 'বার্ষিক ছুটি', openingDays: 10 },
  { code: 'SICK', nameEn: 'Sick Leave', nameBn: 'অসুস্থতা ছুটি', openingDays: 10 },
  { code: 'CASUAL', nameEn: 'Casual Leave', nameBn: 'নৈমিত্তিক ছুটি', openingDays: 5 },
];

export interface SeedUser {
  /** The key other rows refer to in this file — never stored. */
  readonly key: string;
  readonly email: string;
  readonly fullName: string;
  readonly role: Role;
  /** The `key` of the line manager; null only for the top manager and the HR officer. */
  readonly managerKey: string | null;
  readonly password: SeedPasswordKind;
}

/**
 * The fixed `manager_id` tree rooted at one top manager (`managerKey: null`).
 *
 * The order is parent-before-child so one pass inserts every row with its
 * `manager_id` already present (users.manager_id is a foreign key).
 *
 * D-P1-19 — one HR officer, eight managers and the demo employees:
 *   hr (HR_OFFICER, manager_id null — the CHECK requires it)
 *   m1 nadia.rahman (the single top manager, manager_id null)
 *   ├── m2 kamal.hossain   ← e1 rina.akter, e2 karim.uddin
 *   │   ├── m5 ayesha.siddika ← e7 sadia.afrin
 *   │   └── m6 rafiq.islam    ← e8 tanvir.hasan
 *   ├── m3 shirin.sultana  ← e3 nusrat.jahan, e4 jamil.ahmed
 *   │   └── m7 taslima.begum  ← e9 mariam.chowdhury
 *   └── m4 imran.khan      ← e5 sumaiya.islam, e6 rafiqul.islam
 *       └── m8 jahangir.alam  ← e10 arif.mahmud
 */
export const SEED_USERS: readonly SeedUser[] = [
  {
    key: 'hr',
    email: 'hr.officer@acme.example',
    fullName: 'Farhana Yasmin',
    role: Role.HR_OFFICER,
    managerKey: null,
    password: 'hrOfficer',
  },
  {
    key: 'm1',
    email: 'nadia.rahman@acme.example',
    fullName: 'Nadia Rahman',
    role: Role.MANAGER,
    managerKey: null,
    password: 'manager',
  },
  {
    key: 'm2',
    email: 'kamal.hossain@acme.example',
    fullName: 'Kamal Hossain',
    role: Role.MANAGER,
    managerKey: 'm1',
    password: 'manager',
  },
  {
    key: 'm3',
    email: 'shirin.sultana@acme.example',
    fullName: 'Shirin Sultana',
    role: Role.MANAGER,
    managerKey: 'm1',
    password: 'manager',
  },
  {
    key: 'm4',
    email: 'imran.khan@acme.example',
    fullName: 'Imran Khan',
    role: Role.MANAGER,
    managerKey: 'm1',
    password: 'manager',
  },
  {
    key: 'm5',
    email: 'ayesha.siddika@acme.example',
    fullName: 'Ayesha Siddika',
    role: Role.MANAGER,
    managerKey: 'm2',
    password: 'manager',
  },
  {
    key: 'm6',
    email: 'rafiq.islam@acme.example',
    fullName: 'Rafiq Islam',
    role: Role.MANAGER,
    managerKey: 'm2',
    password: 'manager',
  },
  {
    key: 'm7',
    email: 'taslima.begum@acme.example',
    fullName: 'Taslima Begum',
    role: Role.MANAGER,
    managerKey: 'm3',
    password: 'manager',
  },
  {
    key: 'm8',
    email: 'jahangir.alam@acme.example',
    fullName: 'Jahangir Alam',
    role: Role.MANAGER,
    managerKey: 'm4',
    password: 'manager',
  },
  {
    key: 'e1',
    email: 'rina.akter@acme.example',
    fullName: 'Rina Akter',
    role: Role.EMPLOYEE,
    managerKey: 'm2',
    password: 'employee',
  },
  {
    key: 'e2',
    email: 'karim.uddin@acme.example',
    fullName: 'Md. Karim Uddin',
    role: Role.EMPLOYEE,
    managerKey: 'm2',
    password: 'employee',
  },
  {
    key: 'e3',
    email: 'nusrat.jahan@acme.example',
    fullName: 'Nusrat Jahan',
    role: Role.EMPLOYEE,
    managerKey: 'm3',
    password: 'employee',
  },
  {
    key: 'e4',
    email: 'jamil.ahmed@acme.example',
    fullName: 'Jamil Ahmed',
    role: Role.EMPLOYEE,
    managerKey: 'm3',
    password: 'employee',
  },
  {
    key: 'e5',
    email: 'sumaiya.islam@acme.example',
    fullName: 'Sumaiya Islam',
    role: Role.EMPLOYEE,
    managerKey: 'm4',
    password: 'employee',
  },
  {
    key: 'e6',
    email: 'rafiqul.islam@acme.example',
    fullName: 'Rafiqul Islam',
    role: Role.EMPLOYEE,
    managerKey: 'm4',
    password: 'employee',
  },
  {
    key: 'e7',
    email: 'sadia.afrin@acme.example',
    fullName: 'Sadia Afrin',
    role: Role.EMPLOYEE,
    managerKey: 'm5',
    password: 'employee',
  },
  {
    key: 'e8',
    email: 'tanvir.hasan@acme.example',
    fullName: 'Tanvir Hasan',
    role: Role.EMPLOYEE,
    managerKey: 'm6',
    password: 'employee',
  },
  {
    key: 'e9',
    email: 'mariam.chowdhury@acme.example',
    fullName: 'Mariam Chowdhury',
    role: Role.EMPLOYEE,
    managerKey: 'm7',
    password: 'employee',
  },
  {
    key: 'e10',
    email: 'arif.mahmud@acme.example',
    fullName: 'Arif Mahmud',
    role: Role.EMPLOYEE,
    managerKey: 'm8',
    password: 'employee',
  },
  // --- The three demo login accounts (published in the README) ---------------
  // They share one published demo password (`SEED_DEMO_PASSWORD`), hashed by the
  // seed through the same `hash()` as every other account before insert.
  // The demo employee reports to the demo manager, so the pair can run the
  // apply → approve workflow end to end; the demo manager reports to the top
  // manager like the other line managers, and the demo HR officer has no line
  // manager (the users_manager_shape CHECK requires that).
  {
    key: 'demoManager',
    email: 'manager@gmail.com',
    fullName: 'Demo Manager',
    role: Role.MANAGER,
    managerKey: 'm1',
    password: 'demo',
  },
  {
    key: 'demoEmployee',
    email: 'employee@gmail.com',
    fullName: 'Demo Employee',
    role: Role.EMPLOYEE,
    managerKey: 'demoManager',
    password: 'demo',
  },
  {
    key: 'demoHr',
    email: 'hr@gmail.com',
    fullName: 'Demo HR Officer',
    role: Role.HR_OFFICER,
    managerKey: null,
    password: 'demo',
  },
];

/**
 * The `en` / `bn` template set — one generic template per locale
 * (`leave_type_id IS NULL`) carrying the seven placeholders
 * (`domain/letter-rules.ts` LETTER_PLACEHOLDERS).
 */
export const SEED_TEMPLATES: Readonly<Record<Locale, string>> = {
  [Locale.EN]: [
    'Leave Approval Letter',
    '',
    'Employee: {{employeeName}}',
    'Leave type: {{leaveType}}',
    'From: {{startDate}}',
    'To: {{endDate}}',
    'Total working days: {{totalWorkingDays}}',
    'Status: {{approvalStatus}}',
    'Approved on: {{approvalDate}}',
  ].join('\n'),
  [Locale.BN]: [
    'ছুটির অনুমোদন পত্র',
    '',
    'কর্মচারীর নাম: {{employeeName}}',
    'ছুটির ধরন: {{leaveType}}',
    'শুরুর তারিখ: {{startDate}}',
    'শেষ তারিখ: {{endDate}}',
    'মোট কর্মদিবস: {{totalWorkingDays}}',
    'অবস্থা: {{approvalStatus}}',
    'অনুমোদনের তারিখ: {{approvalDate}}',
  ].join('\n'),
};

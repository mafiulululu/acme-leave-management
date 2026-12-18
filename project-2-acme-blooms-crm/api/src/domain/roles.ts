/**
 * Access — FR-05.
 *
 * Two roles. The owner sees every lead; a salesperson sees only the leads
 * assigned to them. `canAccessLead` is the single place that decision is made,
 * so a route that forgets to call it is the only way a leak happens — and the
 * repository queries are scoped by the same rule as a second line.
 */

export const Role = {
  OWNER: 'OWNER',
  SALESPERSON: 'SALESPERSON',
} as const;

export type Role = (typeof Role)[keyof typeof Role];

export const ROLES: readonly Role[] = [Role.OWNER, Role.SALESPERSON];

export interface Actor {
  readonly id: string;
  readonly name: string;
  readonly role: Role;
}

export interface OwnedLead {
  readonly assignedToId: string;
}

export function isOwner(actor: Actor): boolean {
  return actor.role === Role.OWNER;
}

/** The owner sees everything; a salesperson sees only their own leads. */
export function canAccessLead(actor: Actor, lead: OwnedLead): boolean {
  return isOwner(actor) || lead.assignedToId === actor.id;
}

/** Only the owner reassigns a lead between salespeople. */
export function canReassignLead(actor: Actor): boolean {
  return isOwner(actor);
}

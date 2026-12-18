import { Role, canAccessLead, canReassignLead, isOwner } from '../../src/domain/roles';

const owner = { id: 'owner-1', name: 'Nusrat', role: Role.OWNER };
const karim = { id: 'karim-1', name: 'Karim', role: Role.SALESPERSON };
const sumi = { id: 'sumi-1', name: 'Sumi', role: Role.SALESPERSON };

describe('role-based access — FR-05', () => {
  it('lets the owner see every lead', () => {
    expect(canAccessLead(owner, { assignedToId: 'karim-1' })).toBe(true);
    expect(canAccessLead(owner, { assignedToId: 'sumi-1' })).toBe(true);
  });

  it('lets a salesperson see only their own leads', () => {
    expect(canAccessLead(karim, { assignedToId: 'karim-1' })).toBe(true);
    expect(canAccessLead(sumi, { assignedToId: 'karim-1' })).toBe(false);
  });

  it('lets only the owner reassign a lead', () => {
    expect(canReassignLead(owner)).toBe(true);
    expect(canReassignLead(karim)).toBe(false);
  });

  it('identifies the owner role', () => {
    expect(isOwner(owner)).toBe(true);
    expect(isOwner(karim)).toBe(false);
  });
});

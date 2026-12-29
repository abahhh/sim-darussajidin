import { canTransition, offCampusOf, permitCode } from './permit-rules.js';
describe('perizinan rules', () => {
  const startDate = new Date('2027-01-01T00:00:00Z');
  const endDate = new Date('2027-01-02T00:00:00Z');
  const now = new Date('2027-01-01T12:00:00Z');
  const row = { status: 'APPROVED' as const, offCampus: true, startDate, endDate, departedAt: null, returnedAt: null };
  it('forces travel for pulang and allows sickness inside', () => {
    expect(offCampusOf('PULANG', false)).toBe(true);
    expect(offCampusOf('SAKIT', false)).toBe(false);
    expect(permitCode()).toMatch(/^PMT-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{10}$/);
  });
  it('only allows departure during approved travel', () => {
    expect(canTransition(row, 'depart', now)).toBe(true);
    expect(canTransition(row, 'depart', new Date(startDate.getTime()-1))).toBe(false);
    expect(canTransition(row, 'depart', endDate)).toBe(false);
    expect(canTransition({...row, status:'PENDING'}, 'depart', now)).toBe(false);
    expect(canTransition({...row, offCampus:false}, 'depart', now)).toBe(false);
  });
  it('requires actual departure but allows late return', () => {
    expect(canTransition(row, 'return', now)).toBe(false);
    expect(canTransition({...row, departedAt:now}, 'return', new Date(endDate.getTime()+1))).toBe(true);
    expect(canTransition({...row, status:'COMPLETED', departedAt:now}, 'return', endDate)).toBe(false);
  });
  it('permits pending cancellation/rejection but not approval of expired leave', () => {
    const pending = {...row, status:'PENDING' as const};
    expect(canTransition(pending, 'approve', endDate)).toBe(false);
    expect(canTransition(pending, 'reject', now)).toBe(true);
    expect(canTransition(pending, 'cancel', now)).toBe(true);
    expect(canTransition({...row, offCampus:false}, 'complete', now)).toBe(true);
  });
});

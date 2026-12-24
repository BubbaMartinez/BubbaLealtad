import { dueText, isDue } from './plan';

describe('vigencia del plan', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date(2027, 0, 10, 12) }));
  afterEach(() => vi.useRealTimers());

  it('cuenta días de calendario, no periodos de 24 horas', () => {
    expect(dueText(new Date(2027, 0, 11, 1))).toBe('Vence mañana');
    expect(dueText(new Date(2027, 0, 13, 23, 59))).toBe('Vence en 3 días');
    expect(dueText(new Date(2027, 0, 10, 23, 59))).toBe('Vence hoy');
    expect(dueText(new Date(2027, 0, 10, 8))).toBe('Venció hoy');
    expect(dueText(new Date(2027, 0, 5, 23, 59))).toBe('Venció hace 5 días');
    expect(dueText(null)).toBe('Sin fecha de vencimiento');
  });

  it('por vencer incluye los vencidos, pero no los suspendidos ni los que no vencen', () => {
    const planExpiresAt = new Date(2027, 0, 5);
    expect(isDue({ planStatus: 'active', planExpiresAt })).toBe(true);
    expect(isDue({ planStatus: 'trial', planExpiresAt: new Date(2027, 0, 17) })).toBe(true);
    expect(isDue({ planStatus: 'trial', planExpiresAt: new Date(2027, 0, 18) })).toBe(false);
    expect(isDue({ planStatus: 'suspended', planExpiresAt })).toBe(false);
    expect(isDue({ planStatus: 'active', planExpiresAt: null })).toBe(false);
  });
});

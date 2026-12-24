import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { toDateInput } from '../../../core/dates';
import { Plan } from '../../../core/models/business.model';
import { BusinessAdminService } from '../../../core/services/business-admin.service';
import { MetricsService } from '../../../core/services/metrics.service';
import { BusinessPlan } from './business-plan';

const metrics = {
  customers: 12,
  stampsToday: 3,
  stampsMonth: 40,
  rewardsAvailable: 2,
  rewardsRedeemed: 5,
};

async function open(plan: Plan, updatePlan = vi.fn<BusinessAdminService['updatePlan']>()) {
  const business = { id: 'b1', slug: 'cafe-nube', name: 'Café Nube', ...plan };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: BusinessAdminService, useValue: { listAll: async () => [business], updatePlan } },
      { provide: MetricsService, useValue: { ofBusiness: async () => metrics } },
    ],
  });
  const fixture = TestBed.createComponent(BusinessPlan);
  fixture.componentRef.setInput('id', 'b1');
  await fixture.whenStable();
  const host = fixture.nativeElement as HTMLElement;
  const click = async (label: string) => {
    const targets = [...host.querySelectorAll<HTMLElement>('button, label')];
    targets.find((el) => el.textContent!.trim() === label)!.click();
    await fixture.whenStable();
  };
  return { host, text: () => host.textContent!, click, updatePlan };
}

describe('BusinessPlan', () => {
  afterEach(() => vi.restoreAllMocks());

  it('avisa qué pasa antes de suspender y conserva la vigencia', async () => {
    const planExpiresAt = new Date(2030, 0, 5, 23, 59, 59, 999);
    const { text, click, updatePlan } = await open({ planStatus: 'active', planExpiresAt });
    await click('Suspendido');
    expect(text()).toContain('no podrá dar sellos');
    expect(updatePlan).not.toHaveBeenCalled();
    await click('Suspender negocio');
    expect(updatePlan).toHaveBeenCalledExactlyOnceWith('b1', {
      planStatus: 'suspended',
      planExpiresAt,
    });
    expect(text()).toContain('Negocio suspendido.');
  });

  it('reactiva y suma 30 días desde hoy si la fecha ya pasó', async () => {
    const { click, updatePlan } = await open({
      planStatus: 'suspended',
      planExpiresAt: new Date(2020, 0, 5),
    });
    await click('Activo');
    await click('Sumar 30 días');
    await click('Reactivar negocio');
    const expected = new Date();
    expected.setDate(expected.getDate() + 30);
    const [, plan] = updatePlan.mock.calls[0];
    expect(plan.planStatus).toBe('active');
    expect(toDateInput(plan.planExpiresAt!)).toBe(toDateInput(expected));
  });

  it('si no se guardó, lo dice y no muestra el nuevo estado', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { host, text, click } = await open(
      { planStatus: 'active', planExpiresAt: null },
      vi.fn().mockRejectedValue({ code: 'no_rows' }),
    );
    await click('Suspendido');
    await click('Suspender negocio');
    expect(text()).toContain('No se guardó');
    expect(host.querySelector('h1 + p')!.textContent).toBe('Activo');
  });
});

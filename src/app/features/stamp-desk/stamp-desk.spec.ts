import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { Mock } from 'vitest';
import { provideRouter } from '@angular/router';
import { Business } from '../../core/models/business.model';
import { SupabaseService } from '../../core/services/supabase.service';
import { StampDesk } from './stamp-desk';

const business = {
  id: 'b1',
  slug: 'cafe-nube',
  name: 'Café Nube',
  stampsRequired: 5,
  rewardTitle: 'Café gratis',
  planStatus: 'active',
} as Business;
const maria = { name: 'María López', customer_qr_code: 'ABCD2345', current_stamps: 4 };

describe('StampDesk', () => {
  let fixture: ComponentFixture<StampDesk>;
  let grant: Mock<(args: unknown) => unknown>;
  const text = () => fixture.nativeElement.textContent as string;

  /** La búsqueda espera a que se termine de teclear. */
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    await fixture.whenStable();
  };
  const click = async (label: string) => {
    const buttons = [...fixture.nativeElement.querySelectorAll('button')] as HTMLButtonElement[];
    buttons.find((b) => b.textContent!.includes(label) || b.ariaLabel === label)!.click();
    await fixture.whenStable();
  };
  const search = async (query: string) => {
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = query;
    input.dispatchEvent(new Event('input'));
    await settle();
  };

  beforeEach(async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    grant = vi.fn();
    const rpc = async (name: string, args: { p_query?: string }) =>
      name === 'grant_stamps'
        ? grant(args)
        : { data: ['', 'ABCD2345'].includes(args.p_query!) ? [maria] : [], error: null };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SupabaseService, useValue: { isConfigured: true, client: { rpc } } },
      ],
    });
    fixture = TestBed.createComponent(StampDesk);
    fixture.componentRef.setInput('business', business);
    await fixture.whenStable();
  });
  afterEach(() => vi.restoreAllMocks());

  it('encuentra sin acento, da el sello y muestra el premio', async () => {
    grant.mockResolvedValue({
      data: {
        customer_name: 'María López',
        current_stamps: 0,
        stamps_required: 5,
        rewards_issued: 1,
      },
      error: null,
    });
    await search('maria');
    await click('María López');
    expect(text()).toContain('Con esto gana: Café gratis');
    await click('Dar 1 sello');

    expect(grant).toHaveBeenCalledExactlyOnceWith({
      p_business_id: 'b1',
      p_customer_qr: 'ABCD2345',
      p_stamps_to_add: 1,
    });
    expect(text()).toContain('Ganó un premio');
  });

  it('un código que no está en la lista se atiende como cliente nuevo', async () => {
    await search('wxyz-6789');
    await click('Usar el código WXYZ-6789');
    expect(text()).toContain('Cliente nuevo');
  });

  it('si se pierde la red no afirma que los sellos fallaron', async () => {
    grant.mockResolvedValue({ data: null, error: { code: '', message: 'Failed to fetch' } });
    await click('María López');
    await click('Dar 1 sello');
    expect(text()).toContain('no sabemos si los sellos se dieron');
  });
});

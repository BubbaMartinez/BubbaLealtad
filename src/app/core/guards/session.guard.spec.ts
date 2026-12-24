import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { LoyaltyService } from '../services/loyalty.service';
import { SupabaseService } from '../services/supabase.service';

async function open(
  url: string,
  hasSession: boolean,
  hasRole: (slug: string, userId: string, roles: string[]) => Promise<boolean>,
) {
  const session = hasSession ? { user: { id: 'u1' } } : null;
  const single = async () => ({ data: { id: 'u1', name: 'Ana' }, error: null });
  const client = {
    auth: {
      onAuthStateChange: (listener: (event: string, value: unknown) => void) =>
        setTimeout(() => listener('INITIAL_SESSION', session)),
    },
    from: () => ({ select: () => ({ eq: () => ({ single }) }) }),
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes, withComponentInputBinding()),
      { provide: SupabaseService, useValue: { isConfigured: true, client } },
      { provide: LoyaltyService, useValue: { hasRole, listMemberships: async () => [] } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  await harness.fixture.whenStable();
  return harness.fixture.nativeElement.textContent as string;
}

describe('guards de sesión', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sin sesión pide entrar y recuerda a dónde volver', async () => {
    await open('/cafe-nube/admin', false, async () => true);
    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Fcafe-nube%2Fadmin');
  });

  it('con sesión, la portada lleva a Mis tarjetas', async () => {
    expect(await open('/', true, async () => false)).toContain('Aún no tienes tarjetas');
    expect(TestBed.inject(Router).url).toBe('/wallet');
  });

  it('un cliente no abre el mostrador', async () => {
    const text = await open('/cafe-nube/admin', true, async () => false);
    expect(text).toContain('Tu cuenta no tiene permiso en este negocio');
  });

  it('un cajero no abre las promociones', async () => {
    const text = await open('/cafe-nube/admin/promos', true, async (_slug, _user, roles) =>
      roles.includes('staff'),
    );
    expect(text).toContain('Tu cuenta no tiene permiso en este negocio');
  });

  it('un error de red no se confunde con falta de permiso', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const text = await open('/cafe-nube/admin', true, () => Promise.reject(new Error('red')));
    expect(text).toContain('No pudimos cargar esta página');
  });
});

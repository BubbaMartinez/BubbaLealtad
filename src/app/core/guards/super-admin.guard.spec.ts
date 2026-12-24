import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { SupabaseService } from '../services/supabase.service';

/** Abre /super-admin con la sesión de una cuenta (null = sin sesión). */
async function open(globalRole: 'user' | 'super_admin' | null) {
  const session = globalRole && { user: { id: 'u1' } };
  const profile = {
    id: 'u1',
    name: 'Ana',
    global_role: globalRole,
    email_or_phone: 'ana@example.com',
    customer_qr_code: 'ABCD2345',
  };
  const rpc = vi.fn(async () => ({ data: [], error: null }));
  const client = {
    // La sesión llega después de abrir la página, como en la app real.
    auth: {
      onAuthStateChange: (listener: (event: string, value: unknown) => void) =>
        setTimeout(() => listener('INITIAL_SESSION', session)),
    },
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: profile, error: null }) }) }),
    }),
    rpc,
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes, withComponentInputBinding()),
      { provide: SupabaseService, useValue: { isConfigured: true, client } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl('/super-admin');
  await harness.fixture.whenStable();
  return { text: harness.fixture.nativeElement.textContent as string, rpc };
}

describe('superAdminGuard', () => {
  it('sin sesión pide entrar y recuerda a dónde volver', async () => {
    await open(null);
    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Fsuper-admin');
  });

  it('a otra cuenta le avisa que no tiene permiso y no consulta negocios', async () => {
    const { text, rpc } = await open('user');
    expect(text).toContain('Tu cuenta no puede abrir esta página');
    expect(rpc).not.toHaveBeenCalled();
  });

  it('al super admin le muestra sus negocios', async () => {
    const { text, rpc } = await open('super_admin');
    expect(rpc).toHaveBeenCalledWith('list_businesses');
    expect(text).toContain('Todavía no hay negocios');
  });
});

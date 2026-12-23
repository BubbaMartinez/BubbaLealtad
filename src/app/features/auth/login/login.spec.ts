import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Component } from '@angular/core';
import { SupabaseService } from '../../../core/services/supabase.service';
import { Login } from './login';

@Component({ template: 'destino' })
class Destination {}

type Listener = (event: string, session: { user: { id: string } } | null) => void;

/** Supabase simulado: recuerda el nombre guardado y permite abrir la sesión. */
function fakeSupabase(name: string) {
  let emit: Listener = () => undefined;
  const row = { id: 'u1', name, global_role: 'user', email_or_phone: null, customer_qr_code: 'X' };
  const update = vi.fn(() => ({ eq: async () => ({ error: null }) }));
  const signIn = () => emit('SIGNED_IN', { user: { id: 'u1' } });
  const auth = {
    onAuthStateChange: (listener: Listener) => {
      emit = listener;
      listener('INITIAL_SESSION', null);
    },
    signInWithOtp: vi.fn(async (): Promise<{ error: unknown }> => ({ error: null })),
    verifyOtp: vi.fn(async () => {
      signIn();
      return { error: null };
    }),
    signInWithOAuth: vi.fn(async () => ({ error: null })),
  };
  const from = () => ({
    select: () => ({ eq: () => ({ single: async () => ({ data: row, error: null }) }) }),
    update,
  });
  return { auth, update, signIn, service: { isConfigured: true, client: { auth, from } } };
}

async function setup(url: string, name = 'Ana') {
  const supabase = fakeSupabase(name);
  TestBed.configureTestingModule({
    providers: [
      provideRouter(
        [
          { path: 'login', component: Login },
          { path: '**', component: Destination },
        ],
        withComponentInputBinding(),
      ),
      { provide: SupabaseService, useValue: supabase.service },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  const page = harness.fixture.nativeElement as HTMLElement;
  const submit = async (value: string) => {
    page.querySelector('input')!.value = value;
    page.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await harness.fixture.whenStable();
  };
  return { ...supabase, harness, page, submit, router: TestBed.inject(Router) };
}

describe('Login', () => {
  afterEach(() => vi.restoreAllMocks());

  it('entra con el código del correo y regresa al negocio', async () => {
    const { auth, page, submit, router, harness } = await setup('/login?returnUrl=%2Fcafe-nube');

    await submit(' ana@example.com ');
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: 'ana@example.com',
      options: { emailRedirectTo: `${location.origin}/login?returnUrl=%2Fcafe-nube` },
    });
    expect(page.textContent).toContain('Revisa tu correo');

    await submit('123456');
    await harness.fixture.whenStable();
    expect(auth.verifyOtp).toHaveBeenCalledWith({
      email: 'ana@example.com',
      token: '123456',
      type: 'email',
    });
    expect(router.url).toBe('/cafe-nube');
  });

  it('pide el nombre a quien entra por primera vez antes de continuar', async () => {
    const { signIn, page, submit, update, router, harness } = await setup(
      '/login?returnUrl=%2Fcafe-nube',
      '',
    );
    signIn();
    await harness.fixture.whenStable();
    expect(page.textContent).toContain('¿Cómo te llamas?');

    await submit('   ');
    expect(update).not.toHaveBeenCalled();

    await submit('Ana');
    await harness.fixture.whenStable();
    expect(update).toHaveBeenCalledWith({ name: 'Ana' });
    expect(router.url).toBe('/cafe-nube');
  });

  it('no regresa a direcciones de otros sitios', async () => {
    const { signIn, router, harness } = await setup('/login?returnUrl=https:%2F%2Fmalo.example');
    signIn();
    await harness.fixture.whenStable();

    expect(router.url).toBe('/');
  });

  it('explica cuando el enlace del correo ya venció', async () => {
    const { page } = await setup('/login#error=access_denied&error_code=otp_expired');

    expect(page.querySelector('[role=alert]')!.textContent).toContain('ya venció');
  });

  it('si el correo no se pudo enviar, lo dice y deja corregirlo', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { auth, page, submit } = await setup('/login');
    auth.signInWithOtp.mockResolvedValue({ error: { code: 'over_email_send_rate_limit' } });
    await submit('ana@example.com');

    expect(page.querySelector('[role=alert]')!.textContent).toContain('Espera unos minutos');
    expect(page.querySelector('input[type=email]')).not.toBeNull();
  });
});

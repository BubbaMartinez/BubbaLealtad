import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { SupabaseService } from './core/services/supabase.service';
import { TenantService } from './core/services/tenant.service';

const row = {
  id: '1',
  slug: 'cafe-nube',
  name: 'Café Nube',
  slogan: null,
  opening_hours: null,
  logo_url: null,
  whatsapp_link: null,
  location_url: null,
  theme_palette_id: 'verde-fresco',
  stamps_required: 8,
  reward_title: 'Café gratis',
  reward_description: null,
  plan_status: 'active',
};

/** Abre una ruta con una respuesta simulada de Supabase. */
async function open(url: string, response: { data: unknown; error: unknown }, isConfigured = true) {
  const eq = vi.fn(() => ({ maybeSingle: async () => response }));
  const auth = {
    onAuthStateChange: (listener: (event: string, session: null) => void) =>
      listener('INITIAL_SESSION', null),
  };
  const client = { auth, from: () => ({ select: () => ({ eq }) }) };
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes, withComponentInputBinding()),
      { provide: SupabaseService, useValue: { isConfigured, client } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  return { text: harness.fixture.nativeElement.textContent as string, eq };
}

describe('rutas', () => {
  afterEach(() => vi.restoreAllMocks());

  it('/:slug muestra el negocio con su paleta y su título', async () => {
    const { text, eq } = await open('/Cafe-Nube', { data: row, error: null });

    expect(eq).toHaveBeenCalledWith('slug', 'cafe-nube');
    expect(text).toContain('Café Nube');
    expect(text).toContain('Al juntar 8 sellos');
    expect(document.documentElement.getAttribute('data-theme')).toBe('verde-fresco');
    expect(document.title).toBe('Café Nube');
    expect(TestBed.inject(TenantService).current()?.rewardTitle).toBe('Café gratis');
  });

  it('un slug que no existe muestra el aviso y quita la marca anterior', async () => {
    document.documentElement.setAttribute('data-theme', 'terracota');
    const { text } = await open('/no-existe', { data: null, error: null });

    expect(text).toContain('No encontramos este negocio');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('un error de red no se confunde con un negocio inexistente', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { text } = await open('/cafe-nube', { data: null, error: new Error('red') });

    expect(text).toContain('No pudimos cargar esta página');
  });

  it('sin Supabase configurado explica qué falta', async () => {
    const { text } = await open('/cafe-nube', { data: null, error: null }, false);

    expect(text).toContain('Falta conectar Supabase');
    expect(TestBed.inject(Router).url).toBe('/');
  });
});

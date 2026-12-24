import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Business } from '../../core/models/business.model';
import { BrandService } from '../../core/services/brand.service';
import { BrandForm } from './brand-form';

const business: Business = {
  id: 'b1',
  slug: 'cafe-nube',
  name: 'Café Nube',
  slogan: null,
  openingHours: null,
  logoUrl: 'https://example.com/logo.webp',
  whatsappLink: null,
  locationUrl: null,
  themePaletteId: 'cafe-artesanal',
  stampsRequired: 8,
  rewardTitle: 'Café gratis',
  rewardDescription: null,
  planStatus: 'active',
};

async function open(changes: Partial<Business> = {}, save = vi.fn(async () => undefined)) {
  const removeLogo = vi.fn(async () => undefined);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: BrandService, useValue: { save, removeLogo, uploadLogo: vi.fn() } },
    ],
  });
  const fixture = TestBed.createComponent(BrandForm);
  fixture.componentRef.setInput('business', { ...business, ...changes });
  await fixture.whenStable();
  const host = fixture.nativeElement as HTMLElement;
  const type = async (name: string, value: string) => {
    const field = host.querySelector<HTMLInputElement>(`[name=${name}]`)!;
    field.value = value;
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  const click = async (label: string) => {
    [...host.querySelectorAll('button')].find((b) => b.textContent!.trim() === label)!.click();
    await fixture.whenStable();
  };
  return { text: () => host.textContent!, type, click, save, removeLogo };
}

describe('BrandForm', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('data-theme');
  });

  it('guarda los datos limpios y el teléfono como liga de WhatsApp', async () => {
    const { text, type, click, save } = await open();
    await type('slogan', '  Recién tostado ');
    await type('phone', '55 1234 5678');
    await click('Guardar cambios');
    expect(save).toHaveBeenCalledExactlyOnceWith(
      'b1',
      expect.objectContaining({
        name: 'Café Nube',
        slogan: 'Recién tostado',
        openingHours: null,
        whatsappLink: 'https://wa.me/525512345678',
        logoUrl: business.logoUrl,
      }),
    );
    expect(text()).toContain('Cambios guardados');
  });

  it('un teléfono incompleto no se guarda', async () => {
    const { text, type, click, save } = await open();
    await type('phone', '5512');
    await click('Guardar cambios');
    expect(save).not.toHaveBeenCalled();
    expect(text()).toContain('10 dígitos');
  });

  it('borra el archivo del logo solo después de guardar sin él', async () => {
    const { click, save, removeLogo } = await open();
    await click('Quitar logo');
    expect(removeLogo).not.toHaveBeenCalled();
    await click('Guardar cambios');
    expect(save).toHaveBeenCalledWith('b1', expect.objectContaining({ logoUrl: null }));
    expect(removeLogo).toHaveBeenCalledExactlyOnceWith('b1');
  });

  it('avisa qué pasa con los sellos al cambiar la meta', async () => {
    const { text, type } = await open();
    expect(text()).not.toContain('conservan sus sellos');
    await type('stamps', '5');
    expect(text()).toContain('conservan sus sellos');
  });

  it('si la base de datos no cambió nada, lo dice', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { text, click } = await open({}, vi.fn().mockRejectedValue({ code: 'no_rows' }));
    await click('Guardar cambios');
    expect(text()).toContain('No se guardó');
    expect(text()).not.toContain('Cambios guardados');
  });

  it('un negocio suspendido no puede editar', async () => {
    const { text } = await open({ planStatus: 'suspended' });
    expect(text()).toContain('Negocio suspendido');
    expect(text()).not.toContain('Guardar cambios');
  });
});

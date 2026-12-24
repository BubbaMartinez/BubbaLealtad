import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Announcement } from '../../core/models/announcement.model';
import { Business } from '../../core/models/business.model';
import { AnnouncementService } from '../../core/services/announcement.service';
import { PromoManager } from './promo-manager';

const DAY = 24 * 60 * 60 * 1000;
const promo: Announcement = {
  id: 'a1',
  title: '2x1 en latte',
  body: 'Todos los martes',
  category: 'promocion',
  imageUrl: null,
  expiresAt: null,
  isActive: true,
  isFeatured: false,
  createdAt: new Date(),
};

async function open(list: Announcement[], planStatus = 'active', remove = vi.fn()) {
  const setActive = vi.fn(async () => undefined);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: AnnouncementService,
        useValue: { listAll: async () => list, setActive, remove },
      },
    ],
  });
  const fixture = TestBed.createComponent(PromoManager);
  const business = { id: 'b1', slug: 'cafe-nube', name: 'Café Nube', planStatus } as Business;
  fixture.componentRef.setInput('business', business);
  await fixture.whenStable();
  const host = fixture.nativeElement as HTMLElement;
  const click = async (label: string) => {
    [...host.querySelectorAll('button')].find((b) => b.textContent!.trim() === label)!.click();
    await fixture.whenStable();
  };
  return { text: () => host.textContent!, click, setActive, remove };
}

describe('PromoManager', () => {
  afterEach(() => vi.restoreAllMocks());

  it('una promoción vencida se marca y no se ofrece compartir', async () => {
    const { text } = await open([{ ...promo, expiresAt: new Date(Date.now() - DAY) }]);
    expect(text()).toContain('Vencida: tus clientes ya no la ven');
    expect(text()).not.toContain('Compartir por WhatsApp');
  });

  it('pausa una publicación visible', async () => {
    const { click, setActive } = await open([promo]);
    await click('Pausar');
    expect(setActive).toHaveBeenCalledExactlyOnceWith('a1', false);
  });

  it('pide confirmar antes de eliminar', async () => {
    const { click, remove } = await open([promo]);
    await click('Eliminar');
    expect(remove).not.toHaveBeenCalled();
    await click('Sí, eliminar');
    expect(remove).toHaveBeenCalledExactlyOnceWith('b1', promo);
  });

  it('si la base de datos no cambió nada, lo dice', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { text, click } = await open(
      [promo],
      'active',
      vi.fn().mockRejectedValue({ code: 'no_rows' }),
    );
    await click('Eliminar');
    await click('Sí, eliminar');
    expect(text()).toContain('No se guardó el cambio');
  });

  it('un negocio suspendido solo puede consultar', async () => {
    const { text } = await open([promo], 'suspended');
    expect(text()).toContain('Negocio suspendido');
    expect(text()).toContain('2x1 en latte');
    expect(text()).not.toContain('Editar');
  });
});

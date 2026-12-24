import { whatsappShareLink } from './whatsapp-link';

describe('whatsappShareLink', () => {
  it('escribe la promoción y la liga del negocio sin romperse con símbolos', () => {
    const link = whatsappShareLink(
      { name: 'Café Nube', slug: 'cafe-nube' },
      { title: '2x1 & más', body: '¿Vienes? 100% rico', expiresAt: null },
    );
    expect(new URL(link).searchParams.get('text')).toBe(
      `*2x1 & más*\n¿Vienes? 100% rico\n\nCafé Nube: ${location.origin}/cafe-nube`,
    );
  });
});

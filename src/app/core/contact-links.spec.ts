import { locationLink, locationText, phoneFromLink, whatsappLink } from './contact-links';

describe('whatsappLink', () => {
  it.each([
    ['55 1234 5678', 'https://wa.me/525512345678'],
    ['+52 1 55 1234 5678', 'https://wa.me/525512345678'],
    ['+1 (213) 555-0100', 'https://wa.me/12135550100'],
    ['5512', null],
  ])('%s', (phone, link) => expect(whatsappLink(phone)).toBe(link));

  it.each(['5512345678', '+12135550100'])('se vuelve a editar como %s', (phone) =>
    expect(phoneFromLink(whatsappLink(phone))).toBe(phone),
  );
});

describe('locationLink', () => {
  it('saca la liga del texto que comparte Google Maps', () => {
    expect(locationLink('Café Nube\nhttps://maps.app.goo.gl/abc123')).toBe(
      'https://maps.app.goo.gl/abc123',
    );
  });

  it('completa una liga copiada sin https', () => {
    expect(locationLink('maps.app.goo.gl/abc123')).toBe('https://maps.app.goo.gl/abc123');
  });

  it('una dirección abre su búsqueda y se vuelve a editar igual', () => {
    const address = 'Av. Juárez #10, 50% Centro & Sur';
    const link = locationLink(address);
    expect(link).toMatch(/^https:\/\/www\.google\.com\/maps/);
    expect(locationText(link)).toBe(address);
  });

  it('vacío no guarda nada', () => expect(locationLink('  ')).toBeNull());
});

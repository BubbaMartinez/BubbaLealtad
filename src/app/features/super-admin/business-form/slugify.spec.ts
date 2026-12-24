import { slugify } from './slugify';

describe('slugify', () => {
  it.each([
    ['Café Ñandú & Co.', 'cafe-nandu-co'],
    ['  ¡Tacos "La Esquina"! ', 'tacos-la-esquina'],
    ['a'.repeat(39) + ' b', 'a'.repeat(39)],
    ['¿?', ''],
  ])('%s → %s', (text, slug) => expect(slugify(text)).toBe(slug));
});

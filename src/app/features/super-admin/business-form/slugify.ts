/** "Café Ñandú & Co." → "cafe-nandu-co". Cumple businesses_slug_format, salvo el mínimo de 3. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40)
    .replace(/^-|-$/g, '');
}

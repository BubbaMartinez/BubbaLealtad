// Los colores de cada paleta están en src/styles.css, bajo [data-theme='<id>'].
// Los ids también se validan en la base de datos (businesses.theme_palette_id).
export const THEME_PALETTES = [
  { id: 'cafe-artesanal', name: 'Café artesanal' },
  { id: 'azul-moderno', name: 'Azul moderno' },
  { id: 'verde-fresco', name: 'Verde fresco' },
  { id: 'terracota', name: 'Terracota' },
  { id: 'coral-vibrante', name: 'Coral vibrante' },
  { id: 'elegante-oscuro', name: 'Elegante oscuro' },
] as const;

export type ThemePaletteId = (typeof THEME_PALETTES)[number]['id'];

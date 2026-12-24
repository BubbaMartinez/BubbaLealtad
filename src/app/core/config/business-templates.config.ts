import { ThemePaletteId } from './theme-palettes.config';

/** Valores sugeridos por giro al dar de alta un negocio. Todos se pueden cambiar. */
export interface BusinessTemplate {
  name: string;
  themePaletteId: ThemePaletteId;
  stampsRequired: number;
  rewardTitle: string;
  rewardDescription: string;
}

export const BUSINESS_TEMPLATES: readonly BusinessTemplate[] = [
  {
    name: 'Cafetería',
    themePaletteId: 'cafe-artesanal',
    stampsRequired: 8,
    rewardTitle: 'Café gratis',
    rewardDescription: 'Un americano o latte del tamaño que quieras.',
  },
  {
    name: 'Barbería',
    themePaletteId: 'elegante-oscuro',
    stampsRequired: 5,
    rewardTitle: 'Corte gratis',
    rewardDescription: 'Un corte clásico sin costo.',
  },
  {
    name: 'Estética',
    themePaletteId: 'coral-vibrante',
    stampsRequired: 10,
    rewardTitle: 'Manicure gratis',
    rewardDescription: 'Manicure sencillo en tu próxima visita.',
  },
  {
    name: 'Restaurante',
    themePaletteId: 'terracota',
    stampsRequired: 10,
    rewardTitle: 'Platillo gratis',
    rewardDescription: 'Un platillo del menú del día.',
  },
  {
    name: 'Tienda',
    themePaletteId: 'verde-fresco',
    stampsRequired: 12,
    rewardTitle: '$100 de descuento',
    rewardDescription: 'En tu siguiente compra.',
  },
];

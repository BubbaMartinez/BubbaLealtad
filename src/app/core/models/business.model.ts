import { ThemePaletteId } from '../config/theme-palettes.config';

export type PlanStatus = 'trial' | 'active' | 'suspended';

/** Estado comercial de un negocio. Solo lo cambia el super admin. */
export interface Plan {
  planStatus: PlanStatus;
  /** null: no vence. */
  planExpiresAt: Date | null;
}

/** Datos públicos de un negocio: los que puede leer cualquier visitante. */
export interface Business {
  id: string;
  slug: string;
  name: string;
  slogan: string | null;
  openingHours: string | null;
  logoUrl: string | null;
  whatsappLink: string | null;
  locationUrl: string | null;
  themePaletteId: ThemePaletteId;
  stampsRequired: number;
  rewardTitle: string;
  rewardDescription: string | null;
  planStatus: PlanStatus;
}

import { inject, Injectable, signal } from '@angular/core';
import { ThemePaletteId } from '../config/theme-palettes.config';
import { Business, PlanStatus } from '../models/business.model';
import { SupabaseService } from './supabase.service';

// La base de datos rechaza select('*'): plan_expires_at no es una columna pública.
const BUSINESS_COLUMNS =
  'id, slug, name, slogan, opening_hours, logo_url, whatsapp_link, location_url, ' +
  'theme_palette_id, stamps_required, reward_title, reward_description, plan_status';

interface BusinessRow {
  id: string;
  slug: string;
  name: string;
  slogan: string | null;
  opening_hours: string | null;
  logo_url: string | null;
  whatsapp_link: string | null;
  location_url: string | null;
  theme_palette_id: ThemePaletteId;
  stamps_required: number;
  reward_title: string;
  reward_description: string | null;
  plan_status: PlanStatus;
}

/** Negocio en el que está navegando la persona. */
@Injectable({ providedIn: 'root' })
export class TenantService {
  private readonly supabase = inject(SupabaseService);
  private readonly business = signal<Business | null>(null);

  readonly current = this.business.asReadonly();

  /** Carga el negocio y lo deja como actual. Devuelve null si no existe. */
  async loadBySlug(slug: string): Promise<Business | null> {
    const { data, error } = await this.supabase.client
      .from('businesses')
      .select(BUSINESS_COLUMNS)
      .eq('slug', slug.toLowerCase())
      .maybeSingle<BusinessRow>();
    if (error) throw error;

    const business = data && toBusiness(data);
    this.business.set(business);
    return business;
  }
}

function toBusiness(row: BusinessRow): Business {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    slogan: row.slogan,
    openingHours: row.opening_hours,
    logoUrl: row.logo_url,
    whatsappLink: row.whatsapp_link,
    locationUrl: row.location_url,
    themePaletteId: row.theme_palette_id,
    stampsRequired: row.stamps_required,
    rewardTitle: row.reward_title,
    rewardDescription: row.reward_description,
    planStatus: row.plan_status,
  };
}

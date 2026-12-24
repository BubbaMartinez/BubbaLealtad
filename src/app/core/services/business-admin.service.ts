import { inject, Injectable } from '@angular/core';
import { ThemePaletteId } from '../config/theme-palettes.config';
import { Plan, PlanStatus } from '../models/business.model';
import { requireRow } from '../require-row';
import { SupabaseService } from './supabase.service';

export interface NewBusiness {
  name: string;
  slug: string;
  ownerEmail: string;
  themePaletteId: ThemePaletteId;
  stampsRequired: number;
  rewardTitle: string;
  rewardDescription: string;
}

/** Fila de la lista del super admin. */
export interface BusinessSummary extends Plan {
  id: string;
  slug: string;
  name: string;
  ownerEmail: string | null;
  /** El dueño todavía no entra a la app con ese correo. */
  ownerPending: boolean;
}

interface BusinessSummaryRow {
  id: string;
  slug: string;
  name: string;
  plan_status: PlanStatus;
  plan_expires_at: string | null;
  owner_email: string | null;
  owner_pending: boolean;
}

/** Alta y consulta de negocios. Los permisos los decide la base de datos. */
@Injectable({ providedIn: 'root' })
export class BusinessAdminService {
  private readonly supabase = inject(SupabaseService);

  async create(business: NewBusiness): Promise<void> {
    const { error } = await this.supabase.client.rpc('create_business', {
      p_slug: business.slug,
      p_name: business.name,
      p_owner_email: business.ownerEmail,
      p_theme_palette_id: business.themePaletteId,
      p_stamps_required: business.stampsRequired,
      p_reward_title: business.rewardTitle,
      p_reward_description: business.rewardDescription,
    });
    if (error) throw error;
  }

  /** Todos los negocios. Solo responde al super admin. */
  async listAll(): Promise<BusinessSummary[]> {
    const { data, error } = await this.supabase.client.rpc('list_businesses');
    if (error) throw error;
    return (data as BusinessSummaryRow[]).map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      planStatus: row.plan_status,
      planExpiresAt: row.plan_expires_at === null ? null : new Date(row.plan_expires_at),
      ownerEmail: row.owner_email,
      ownerPending: row.owner_pending,
    }));
  }

  /** Suspender, reactivar o cambiar la vigencia (RF-18). Tiene efecto inmediato. */
  async updatePlan(businessId: string, plan: Plan): Promise<void> {
    const { data, error } = await this.supabase.client
      .from('businesses')
      .update({
        plan_status: plan.planStatus,
        plan_expires_at: plan.planExpiresAt?.toISOString() ?? null,
      })
      .eq('id', businessId)
      .select('id');
    if (error) throw error;
    requireRow(data);
  }
}

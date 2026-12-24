import { inject, Injectable } from '@angular/core';
import { BusinessMetrics, PlatformMetrics } from '../models/metrics.model';
import { SupabaseService } from './supabase.service';

interface BusinessMetricsRow {
  customers: number;
  stamps_today: number;
  stamps_month: number;
  rewards_available: number;
  rewards_redeemed: number;
}

interface PlatformMetricsRow {
  customers: number;
  stamps_30_days: number;
  rewards_redeemed: number;
  accounts: number;
  database_bytes: number;
  images_bytes: number;
}

/** Totales calculados por la base de datos, que también decide quién puede verlos. */
@Injectable({ providedIn: 'root' })
export class MetricsService {
  private readonly supabase = inject(SupabaseService);

  /** Responde al dueño del negocio y al super admin. */
  async ofBusiness(businessId: string): Promise<BusinessMetrics> {
    // "Hoy" y "este mes" empiezan según el reloj de quien consulta.
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const { data, error } = await this.supabase.client.rpc('business_metrics', {
      p_business_id: businessId,
      p_day_start: dayStart.toISOString(),
      p_month_start: monthStart.toISOString(),
    });
    if (error) throw error;
    const row = data as BusinessMetricsRow;
    return {
      customers: row.customers,
      stampsToday: row.stamps_today,
      stampsMonth: row.stamps_month,
      rewardsAvailable: row.rewards_available,
      rewardsRedeemed: row.rewards_redeemed,
    };
  }

  /** Solo responde al super admin. */
  async ofPlatform(): Promise<PlatformMetrics> {
    const { data, error } = await this.supabase.client.rpc('platform_metrics');
    if (error) throw error;
    const row = data as PlatformMetricsRow;
    return {
      customers: row.customers,
      stamps30Days: row.stamps_30_days,
      rewardsRedeemed: row.rewards_redeemed,
      accounts: row.accounts,
      databaseBytes: row.database_bytes,
      imagesBytes: row.images_bytes,
    };
  }
}

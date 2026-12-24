import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { isDue } from '../../../core/plan';
import { BusinessAdminService } from '../../../core/services/business-admin.service';
import { MetricsService } from '../../../core/services/metrics.service';
import { ThemeService } from '../../../core/services/theme.service';
import { StatTile } from '../../../shared/components/stat-tile';

const MB = 1024 * 1024;

/** Límites del plan gratuito: https://supabase.com/pricing */
const FREE_DATABASE_MB = 500;
const FREE_IMAGES_MB = 1024;
const FREE_ACCOUNTS = 50_000;

/** Panel global del super admin (RF-20): negocios, uso y espacio disponible. */
@Component({
  imports: [DecimalPipe, RouterLink, StatTile],
  selector: 'app-platform-summary',
  templateUrl: './platform-summary.html',
})
export class PlatformSummary {
  private readonly admin = inject(BusinessAdminService);
  private readonly metrics = inject(MetricsService);

  protected readonly summary = resource({
    loader: async () => {
      const [businesses, metrics] = await Promise.all([
        this.admin.listAll(),
        this.metrics.ofPlatform(),
      ]);
      return { businesses, metrics };
    },
  });

  protected readonly counts = computed(() => {
    const all = this.summary.hasValue() ? this.summary.value().businesses : [];
    const suspended = all.filter((b) => b.planStatus === 'suspended').length;
    return { operating: all.length - suspended, suspended, due: all.filter(isDue).length };
  });

  protected readonly usage = computed(() => {
    if (!this.summary.hasValue()) return [];
    const { databaseBytes, imagesBytes, accounts } = this.summary.value().metrics;
    return [
      { name: 'Base de datos', used: databaseBytes / MB, limit: FREE_DATABASE_MB, unit: 'MB' },
      { name: 'Imágenes', used: imagesBytes / MB, limit: FREE_IMAGES_MB, unit: 'MB' },
      { name: 'Cuentas', used: accounts, limit: FREE_ACCOUNTS, unit: '' },
    ];
  });

  constructor() {
    inject(ThemeService).reset();
  }
}

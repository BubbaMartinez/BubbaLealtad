import { Component, inject, input, resource } from '@angular/core';
import { MetricsService } from '../../core/services/metrics.service';
import { StatTile } from './stat-tile';

/** Totales de un negocio (RF-13), para su dueño y para el super admin. */
@Component({
  imports: [StatTile],
  selector: 'app-business-metrics-grid',
  host: { class: 'grid gap-3' },
  template: `
    @if (metrics.hasValue()) {
      <div class="grid grid-cols-2 gap-3">
        <app-stat-tile label="Sellos hoy" [value]="metrics.value().stampsToday" />
        <app-stat-tile label="Sellos este mes" [value]="metrics.value().stampsMonth" />
        <app-stat-tile label="Premios por canjear" [value]="metrics.value().rewardsAvailable" />
        <app-stat-tile label="Premios canjeados" [value]="metrics.value().rewardsRedeemed" />
        <app-stat-tile class="col-span-2" label="Clientes" [value]="metrics.value().customers" />
      </div>
    } @else if (metrics.error()) {
      <p role="alert">No pudimos cargar los totales. Revisa tu conexión a internet.</p>
      <button type="button" class="btn btn-quiet" (click)="metrics.reload()">Reintentar</button>
    } @else {
      <p role="status" class="text-muted">Cargando totales…</p>
    }
  `,
})
export class BusinessMetricsGrid {
  private readonly service = inject(MetricsService);
  readonly businessId = input.required<string>();

  protected readonly metrics = resource({
    params: () => this.businessId(),
    loader: ({ params: businessId }) => this.service.ofBusiness(businessId),
  });
}

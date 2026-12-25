import { Component, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatDay } from '../../core/dates';
import { Business } from '../../core/models/business.model';
import { dueText, PLAN_NAMES } from '../../core/plan';
import { TenantService } from '../../core/services/tenant.service';
import { BusinessMetricsGrid } from '../../shared/components/business-metrics-grid';

/** Resumen del dueño: sus totales (RF-13) y el estado de su plan (RF-18). */
@Component({
  imports: [BusinessMetricsGrid, RouterLink],
  selector: 'app-business-summary',
  template: `
    <header class="bg-primary px-6 py-4 text-primary-contrast">
      <div class="mx-auto max-w-md">
        <a routerLink="/wallet" class="inline-block py-2 font-semibold underline">Inicio</a>
        <h1 class="text-2xl font-bold text-balance wrap-anywhere">
          Resumen de {{ business().name }}
        </h1>
      </div>
    </header>

    <main class="mx-auto grid max-w-md gap-5 p-6">
      @if (business().planStatus === 'suspended') {
        <p class="rounded-2xl border border-muted p-4">
          <strong>Negocio suspendido.</strong> No puedes dar sellos, canjear premios ni editar por
          ahora. Tus datos se conservan completos. Para reactivarlo, escribe a quien te dio de alta
          en la app.
        </p>
      }

      <app-business-metrics-grid [businessId]="business().id" />

      <!-- Si el plan no carga, los totales siguen sirviendo. -->
      @if (plan.hasValue() && plan.value(); as current) {
        <section class="rounded-2xl bg-surface p-5">
          <h2 class="text-xl font-bold">Tu plan</h2>
          <p class="mt-1">{{ planNames[current.planStatus] }}</p>
          @if (current.planStatus !== 'suspended' && current.planExpiresAt; as date) {
            <p class="text-muted">{{ due(date) }}, el {{ day(date) }}.</p>
          }
        </section>
      }
    </main>
  `,
})
export class BusinessSummaryPage {
  private readonly tenant = inject(TenantService);
  readonly business = input.required<Business>();

  protected readonly planNames = PLAN_NAMES;
  protected readonly due = dueText;
  protected readonly day = formatDay;

  protected readonly plan = resource({
    params: () => this.business().id,
    loader: ({ params: businessId }) => this.tenant.loadPlan(businessId),
  });
}

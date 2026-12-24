import { Component, computed, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { endOfDay, formatDay, toDateInput } from '../../../core/dates';
import { PlanStatus } from '../../../core/models/business.model';
import { dueText, PLAN_NAMES } from '../../../core/plan';
import { BusinessAdminService } from '../../../core/services/business-admin.service';
import { ThemeService } from '../../../core/services/theme.service';
import { BusinessMetricsGrid } from '../../../shared/components/business-metrics-grid';

/** Plan de un negocio: suspender, reactivar y cambiar su vigencia (RF-18). */
@Component({
  imports: [BusinessMetricsGrid, RouterLink],
  selector: 'app-business-plan',
  templateUrl: './business-plan.html',
})
export class BusinessPlan {
  private readonly admin = inject(BusinessAdminService);
  /** Llega desde la ruta. */
  readonly id = input.required<string>();

  protected readonly planNames = PLAN_NAMES;
  protected readonly statuses: PlanStatus[] = ['trial', 'active', 'suspended'];
  protected readonly due = dueText;
  protected readonly day = formatDay;

  protected readonly business = resource({
    params: () => this.id(),
    loader: async ({ params: id }) => (await this.admin.listAll()).find((b) => b.id === id) ?? null,
  });
  private readonly saved = computed(() =>
    this.business.hasValue() ? this.business.value() : null,
  );

  protected readonly status = linkedSignal<PlanStatus>(() => this.saved()?.planStatus ?? 'trial');
  /** Valor del campo de fecha; vacío si no vence. */
  protected readonly date = linkedSignal(() => {
    const expiresAt = this.saved()?.planExpiresAt;
    return expiresAt ? toDateInput(expiresAt) : '';
  });
  protected readonly dateIsPast = computed(() => {
    const end = endOfDay(this.date());
    return end !== null && end < new Date();
  });
  protected readonly changed = computed(() => {
    const saved = this.saved();
    if (!saved) return false;
    const savedDate = saved.planExpiresAt ? toDateInput(saved.planExpiresAt) : '';
    return this.status() !== saved.planStatus || this.date() !== savedDate;
  });
  protected readonly action = computed(() => {
    const wasSuspended = this.saved()?.planStatus === 'suspended';
    const willSuspend = this.status() === 'suspended';
    if (wasSuspended === willSuspend) return 'Guardar cambios';
    return willSuspend ? 'Suspender negocio' : 'Reactivar negocio';
  });

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly done = signal('');

  constructor() {
    inject(ThemeService).reset();
  }

  protected setStatus(status: PlanStatus): void {
    this.done.set('');
    this.status.set(status);
  }

  protected setDate(date: string): void {
    this.done.set('');
    this.date.set(date);
  }

  /** Suma desde la vigencia elegida, o desde hoy si ya pasó o no hay. */
  protected addDays(days: number): void {
    const from = endOfDay(this.date());
    const base = from && !this.dateIsPast() ? from : new Date();
    base.setDate(base.getDate() + days);
    this.setDate(toDateInput(base));
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    const saved = this.saved();
    if (!saved || this.busy() || !this.changed()) return;
    const action = this.action();
    const plan = { planStatus: this.status(), planExpiresAt: endOfDay(this.date()) };
    this.busy.set(true);
    this.error.set('');
    this.done.set('');
    try {
      await this.admin.updatePlan(saved.id, plan);
      this.business.set({ ...saved, ...plan });
      this.done.set(
        action === 'Suspender negocio'
          ? 'Negocio suspendido. Ya no puede dar sellos, canjear ni editar.'
          : action === 'Reactivar negocio'
            ? 'Negocio reactivado. Ya puede operar otra vez.'
            : 'Cambios guardados.',
      );
    } catch (error) {
      console.error('No se cambió el plan', error);
      this.error.set(
        (error as { code?: string }).code
          ? 'No se guardó. Revisa que tu cuenta siga siendo la de super admin e intenta otra vez.'
          : 'No pudimos confirmar el cambio. Revisa tu conexión e intenta otra vez.',
      );
    } finally {
      this.busy.set(false);
    }
  }
}

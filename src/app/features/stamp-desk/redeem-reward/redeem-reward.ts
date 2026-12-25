import { Component, computed, inject, input, output, resource, signal } from '@angular/core';
import { formatCode } from '../../../core/codes';
import { Business } from '../../../core/models/business.model';
import { RedeemResult } from '../../../core/models/loyalty.model';
import { LoyaltyService } from '../../../core/services/loyalty.service';
import { alreadyRedeemed, redeemErrorMessage } from './redeem-error-message';

/** Revisa un cupón y lo canjea una sola vez (RF-12). */
@Component({
  selector: 'app-redeem-reward',
  host: { class: 'grid gap-5' },
  template: `
    @if (result(); as done) {
      <section role="status" class="grid gap-3 rounded-2xl bg-surface p-5">
        <h2 class="text-2xl font-bold">Premio canjeado</h2>
        <p class="rounded-xl bg-accent p-4 font-bold wrap-anywhere text-accent-contrast">
          Entrega: {{ done.rewardTitle }}
        </p>
        @if (done.customerName) {
          <p class="wrap-anywhere">Para {{ done.customerName }}</p>
        }
      </section>
      <button type="button" class="btn btn-primary" (click)="closed.emit()">
        Atender a otro cliente
      </button>
    } @else if (coupon.isLoading()) {
      <p role="status" class="text-muted">Revisando el premio…</p>
    } @else {
      <section class="grid gap-4 rounded-2xl bg-surface p-5">
        <div>
          <h2 class="text-2xl font-bold text-balance wrap-anywhere">
            {{ found()?.title ?? 'Canjear premio' }}
          </h2>
          <p class="text-muted">Cupón {{ shortCode() }}</p>
        </div>
        <p role="alert" class="font-semibold empty:hidden">{{ problem() }}</p>
        @if (canRedeem()) {
          <p>El canje no se puede deshacer.</p>
          <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="redeem()">
            Confirmar canje
          </button>
        }
        <button type="button" class="btn btn-quiet" [disabled]="busy()" (click)="closed.emit()">
          {{ canRedeem() ? 'Cancelar' : 'Volver' }}
        </button>
      </section>
    }
  `,
})
export class RedeemReward {
  private readonly loyalty = inject(LoyaltyService);
  readonly business = input.required<Business>();
  readonly code = input.required<string>();
  readonly closed = output<void>();

  /**
   * Vista previa. Queda vacía si el cupón no es de este negocio, si no existe o si
   * quien atiende es cajero: en esos casos decide redeem_reward() al confirmar.
   */
  protected readonly coupon = resource({
    params: () => ({ businessId: this.business().id, code: this.code() }),
    loader: ({ params }) => this.loyalty.findReward(params.businessId, params.code),
  });
  protected readonly found = computed(() =>
    this.coupon.hasValue() ? this.coupon.value() : undefined,
  );
  protected readonly shortCode = computed(() => formatCode(this.code()));
  protected readonly result = signal<RedeemResult | null>(null);
  protected readonly busy = signal(false);
  /** Rechazo definitivo: ya no tiene caso confirmar otra vez. */
  private readonly rejected = signal(false);
  private readonly error = signal('');

  protected readonly problem = computed(() => {
    const redeemedAt = this.found()?.redeemedAt;
    return this.error() || (redeemedAt ? alreadyRedeemed(redeemedAt) : '');
  });
  protected readonly canRedeem = computed(() => !this.rejected() && !this.found()?.redeemedAt);

  protected async redeem(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      this.result.set(await this.loyalty.redeemReward(this.business().id, this.code()));
    } catch (error) {
      console.error('No se canjeó el premio', error);
      const failure = error as { code?: string; message?: string; details?: string };
      this.rejected.set(Boolean(failure.code));
      this.error.set(redeemErrorMessage(failure));
    } finally {
      this.busy.set(false);
    }
  }
}

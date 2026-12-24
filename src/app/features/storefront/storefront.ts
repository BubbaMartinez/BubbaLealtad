import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  resource,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Business } from '../../core/models/business.model';
import { LoyaltyCard } from '../../core/models/loyalty.model';
import { AnnouncementService } from '../../core/services/announcement.service';
import { AuthService } from '../../core/services/auth.service';
import { LoyaltyService } from '../../core/services/loyalty.service';
import { BusinessLogo } from '../../shared/components/business-logo';
import { CodeCard } from '../../shared/components/code-card';
import { StampGrid } from '../../shared/components/stamp-grid';
import { cardNews } from './card-news';

/** Cada cuánto se revisa el saldo mientras el cliente muestra su QR. */
const REFRESH_MS = 5000;

/** Página del negocio: su premio y, con sesión, la tarjeta y el QR del cliente. */
@Component({
  imports: [BusinessLogo, CodeCard, RouterLink, StampGrid],
  selector: 'app-storefront',
  templateUrl: './storefront.html',
})
export class Storefront {
  protected readonly auth = inject(AuthService);
  private readonly loyalty = inject(LoyaltyService);
  private readonly announcements = inject(AnnouncementService);
  readonly business = input.required<Business>();

  /** Si no cargan, la tarjeta sigue sirviendo: solo no se muestra el acceso. */
  protected readonly promos = resource({
    params: () => this.business().id,
    loader: ({ params: businessId }) => this.announcements.listVisible(businessId),
  });

  protected readonly card = resource({
    params: () => {
      const userId = this.auth.userId();
      return userId ? { businessId: this.business().id, userId } : undefined;
    },
    loader: ({ params }) => this.openCard(params.businessId, params.userId),
  });

  /** Aviso de los sellos o premios que llegaron con la página abierta. */
  protected readonly news = signal('');

  /** Premio cuyo QR se está mostrando. Si ya se canjeó, deja de estar en la tarjeta. */
  protected readonly openRewardId = signal<string | null>(null);
  protected readonly openReward = computed(() =>
    this.card.hasValue()
      ? this.card.value().rewards.find((reward) => reward.id === this.openRewardId())
      : undefined,
  );

  constructor() {
    let previous: LoyaltyCard | undefined;
    effect(() => {
      if (!this.card.hasValue()) return;
      const current = this.card.value();
      const text = previous && cardNews(previous, current);
      if (text) this.news.set(text);
      previous = current;
    });

    const refresh = () => void this.refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    });
  }

  /** Abrir la página de un negocio, por ejemplo desde su QR, vincula al cliente. */
  private async openCard(businessId: string, userId: string): Promise<LoyaltyCard> {
    const card = await this.loyalty.loadCard(businessId, userId);
    if (card.role) return card;
    await this.loyalty.join(businessId, userId);
    return { ...card, role: 'customer' };
  }

  /** Actualiza sin mostrar "Cargando" ni borrar la tarjeta si falla la red. */
  private async refresh(): Promise<void> {
    const userId = this.auth.userId();
    if (document.visibilityState !== 'visible' || !userId || !this.card.hasValue()) return;
    const businessId = this.business().id;
    try {
      const latest = await this.loyalty.loadCard(businessId, userId);
      // Mientras respondía pudo cambiar de negocio o cerrar sesión.
      if (this.business().id !== businessId || this.auth.userId() !== userId) return;
      this.card.set(latest);
    } catch (error) {
      console.warn('No se pudo actualizar la tarjeta', error);
    }
  }
}

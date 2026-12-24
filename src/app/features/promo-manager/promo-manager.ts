import { Component, computed, inject, input, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Announcement } from '../../core/models/announcement.model';
import { Business } from '../../core/models/business.model';
import { AnnouncementService } from '../../core/services/announcement.service';
import { whatsappShareLink } from '../../core/whatsapp-link';
import { PromoCard } from '../../shared/components/promo-card';
import { promoErrorMessage } from './promo-error-message';

/** Lista del dueño: pausar, destacar, eliminar y compartir (RF-08 y RF-09). */
@Component({
  imports: [PromoCard, RouterLink],
  selector: 'app-promo-manager',
  templateUrl: './promo-manager.html',
})
export class PromoManager {
  private readonly announcements = inject(AnnouncementService);
  readonly business = input.required<Business>();

  protected readonly shareLink = whatsappShareLink;
  protected readonly suspended = computed(() => this.business().planStatus === 'suspended');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  /** Publicación que espera la confirmación para eliminarse. */
  protected readonly deletingId = signal<string | null>(null);

  protected readonly promos = resource({
    params: () => this.business().id,
    loader: ({ params: businessId }) => this.announcements.listAll(businessId),
  });

  protected isVisible(promo: Announcement): boolean {
    return promo.isActive && !isExpired(promo);
  }

  protected statusText(promo: Announcement): string {
    if (isExpired(promo)) return 'Vencida: tus clientes ya no la ven';
    if (!promo.isActive) return 'En pausa: tus clientes no la ven';
    return promo.isFeatured ? 'Visible y destacada: aparece primero' : 'Visible para tus clientes';
  }

  protected toggleActive(promo: Announcement): Promise<void> {
    return this.change(() => this.announcements.setActive(promo.id, !promo.isActive));
  }

  protected toggleFeatured(promo: Announcement): Promise<void> {
    return this.change(() => this.announcements.setFeatured(promo.id, !promo.isFeatured));
  }

  protected remove(promo: Announcement): Promise<void> {
    return this.change(() => this.announcements.remove(this.business().id, promo));
  }

  private async change(action: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await action();
    } catch (error) {
      console.error('No se cambió la publicación', error);
      this.error.set(promoErrorMessage(error as { code?: string }));
    } finally {
      this.deletingId.set(null);
      this.busy.set(false);
      this.promos.reload();
    }
  }
}

function isExpired(promo: Announcement): boolean {
  return promo.expiresAt !== null && promo.expiresAt <= new Date();
}

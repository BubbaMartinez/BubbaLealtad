import { Component, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Business } from '../../core/models/business.model';
import { AnnouncementService } from '../../core/services/announcement.service';
import { whatsappShareLink } from '../../core/whatsapp-link';
import { PromoCard } from '../../shared/components/promo-card';

/** Muro público de promociones y avisos vigentes (RF-06). */
@Component({
  imports: [PromoCard, RouterLink],
  selector: 'app-promo-board',
  template: `
    <header class="bg-primary px-6 py-4 text-primary-contrast">
      <div class="mx-auto max-w-md">
        <a
          [routerLink]="['/', business().slug]"
          class="inline-block py-2 font-semibold wrap-anywhere underline"
        >
          {{ business().name }}
        </a>
        <h1 class="text-2xl font-bold">Promociones y avisos</h1>
      </div>
    </header>

    <main class="mx-auto grid max-w-md gap-4 p-6">
      @if (promos.error()) {
        <p role="alert">No pudimos cargar las promociones. Revisa tu conexión a internet.</p>
        <button type="button" class="btn btn-quiet" (click)="promos.reload()">Reintentar</button>
      } @else if (promos.hasValue()) {
        @for (promo of promos.value(); track promo.id) {
          <app-promo-card [promo]="promo">
            <a
              [href]="shareLink(business(), promo)"
              target="_blank"
              rel="noopener"
              class="btn btn-quiet"
            >
              Compartir por WhatsApp
            </a>
          </app-promo-card>
        } @empty {
          <p class="text-muted">Este negocio no tiene promociones ni avisos por ahora.</p>
        }
      } @else {
        <p role="status" class="text-muted">Cargando…</p>
      }
    </main>
  `,
})
export class PromoBoard {
  private readonly announcements = inject(AnnouncementService);
  readonly business = input.required<Business>();

  protected readonly shareLink = whatsappShareLink;
  protected readonly promos = resource({
    params: () => this.business().id,
    loader: ({ params: businessId }) => this.announcements.listVisible(businessId),
  });
}

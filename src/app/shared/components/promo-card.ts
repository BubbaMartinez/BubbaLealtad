import { Component, computed, input } from '@angular/core';
import { formatDay } from '../../core/dates';
import { Announcement, ANNOUNCEMENT_CATEGORIES } from '../../core/models/announcement.model';

/** Una promoción o aviso. Los botones de cada pantalla van como contenido. */
@Component({
  selector: 'app-promo-card',
  host: {
    class: 'grid gap-3 rounded-2xl border-2 bg-surface p-5',
    '[class.border-accent]': 'promo().isFeatured',
    '[class.border-transparent]': '!promo().isFeatured',
  },
  template: `
    @if (promo().imageUrl; as url) {
      <img [src]="url" alt="" loading="lazy" class="h-auto w-full rounded-xl" />
    }
    <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <span class="rounded-full bg-accent px-3 py-1 font-bold text-accent-contrast">
        {{ category() }}
      </span>
      <span class="text-muted">{{ when() }}</span>
    </p>
    <h2 class="text-xl font-bold text-balance wrap-anywhere">{{ promo().title }}</h2>
    <p class="wrap-anywhere whitespace-pre-line">{{ promo().body }}</p>
    <ng-content />
  `,
})
export class PromoCard {
  readonly promo = input.required<Announcement>();

  protected readonly category = computed(
    () => ANNOUNCEMENT_CATEGORIES.find(({ id }) => id === this.promo().category)!.name,
  );
  protected readonly when = computed(() => {
    const { expiresAt, createdAt } = this.promo();
    if (!expiresAt) return `Publicado el ${formatDay(createdAt)}`;
    return `${expiresAt <= new Date() ? 'Venció' : 'Hasta'} el ${formatDay(expiresAt)}`;
  });
}

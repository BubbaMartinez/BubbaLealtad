import { formatDay } from './dates';
import { Announcement } from './models/announcement.model';
import { Business } from './models/business.model';

/** Abre WhatsApp con la promoción y la liga del negocio ya escritas (RF-09). */
export function whatsappShareLink(
  business: Pick<Business, 'name' | 'slug'>,
  promo: Pick<Announcement, 'title' | 'body' | 'expiresAt'>,
): string {
  const text = [
    `*${promo.title}*`,
    promo.body,
    ...(promo.expiresAt ? [`Hasta el ${formatDay(promo.expiresAt)}`] : []),
    '',
    `${business.name}: ${location.origin}/${business.slug}`,
  ].join('\n');
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

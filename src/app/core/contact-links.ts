// El dueño escribe un teléfono y una dirección; la base de datos guarda ligas https.

const MAPS_SEARCH = 'https://www.google.com/maps/search/?api=1&query=';

/** Liga de WhatsApp de un teléfono, o null si está incompleto. Sin lada de país es de México. */
export function whatsappLink(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `https://wa.me/52${digits}`;
  // 521 era la forma antigua de los celulares de México.
  if (/^521\d{10}$/.test(digits)) return `https://wa.me/52${digits.slice(3)}`;
  return digits.length >= 11 && digits.length <= 15 ? `https://wa.me/${digits}` : null;
}

export function phoneFromLink(link: string | null): string {
  const digits = link?.match(/^https:\/\/wa\.me\/(\d+)$/)?.[1];
  if (!digits) return '';
  return /^52\d{10}$/.test(digits) ? digits.slice(2) : `+${digits}`;
}

/** Acepta la liga que comparte Google Maps, aunque traiga texto alrededor, o una dirección. */
export function locationLink(text: string): string | null {
  const place = text.trim();
  if (!place) return null;
  const link = place.match(/https?:\/\/\S+/i)?.[0];
  if (link) return link.replace(/^https?/i, 'https');
  // Liga copiada sin https://
  if (/^(maps\.|goo\.gl\/|www\.)\S+$/i.test(place)) return `https://${place}`;
  return MAPS_SEARCH + encodeURIComponent(place);
}

export function locationText(link: string | null): string {
  if (!link?.startsWith(MAPS_SEARCH)) return link ?? '';
  return decodeURIComponent(link.slice(MAPS_SEARCH.length));
}

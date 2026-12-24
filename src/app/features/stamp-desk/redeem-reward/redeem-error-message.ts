import { formatDate } from '@angular/common';

/** Traduce los errores de redeem_reward() para el mostrador. */
export function redeemErrorMessage(error: {
  code?: string;
  message?: string;
  details?: string | null;
}): string {
  const message = error.message ?? '';
  if (message.includes('reward_already_redeemed')) return alreadyRedeemed(error.details);
  if (message.includes('reward_from_other_business')) {
    return 'Este premio es de otro negocio. No lo entregues.';
  }
  if (message.includes('reward_not_found')) {
    return 'Ese código no es de ningún premio. Revísalo o escanea su QR.';
  }
  if (message.includes('business_suspended')) {
    return 'Este negocio está suspendido y no puede canjear premios. Los premios se conservan.';
  }
  if (message.includes('not_business_operator')) {
    return 'Tu cuenta ya no puede canjear premios en este negocio.';
  }
  if (error.code) return 'No se canjeó el premio por un error. Intenta otra vez.';
  // Reintentar es seguro: la base de datos solo canjea cada premio una vez.
  return 'Se perdió la conexión. Confirma otra vez: si el premio ya quedó canjeado, aquí te lo diremos.';
}

export function alreadyRedeemed(date?: string | null): string {
  const time = date ? new Date(date).getTime() : NaN;
  const when = isNaN(time) ? '' : ` el ${formatDate(time, "dd/MM/yyyy 'a las' HH:mm", 'en-US')}`;
  return `Este premio ya se canjeó${when}. No lo entregues otra vez.`;
}

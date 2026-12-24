import { LoyaltyCard } from '../../core/models/loyalty.model';

/** Qué cambió para el cliente entre dos lecturas de su tarjeta, o '' si nada. */
export function cardNews(previous: LoyaltyCard, current: LoyaltyCard): string {
  const known = new Set(previous.rewards.map((reward) => reward.id));
  const won = current.rewards.find((reward) => !known.has(reward.id));
  if (won) return `¡Completaste tu tarjeta! Ganaste: ${won.title}`;
  const pending = new Set(current.rewards.map((reward) => reward.id));
  const used = previous.rewards.find((reward) => !pending.has(reward.id));
  if (used) return `Premio canjeado: ${used.title}. ¡Disfrútalo!`;
  const added = current.currentStamps - previous.currentStamps;
  if (added <= 0) return '';
  return added === 1 ? '¡Recibiste 1 sello!' : `¡Recibiste ${added} sellos!`;
}

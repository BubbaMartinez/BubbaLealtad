import { LoyaltyCard } from '../../core/models/loyalty.model';

/** Qué ganó el cliente entre dos lecturas de su tarjeta, o '' si nada. */
export function cardNews(previous: LoyaltyCard, current: LoyaltyCard): string {
  const known = new Set(previous.rewards.map((reward) => reward.id));
  const won = current.rewards.find((reward) => !known.has(reward.id));
  if (won) return `¡Completaste tu tarjeta! Ganaste: ${won.title}`;
  const added = current.currentStamps - previous.currentStamps;
  if (added <= 0) return '';
  return added === 1 ? '¡Recibiste 1 sello!' : `¡Recibiste ${added} sellos!`;
}

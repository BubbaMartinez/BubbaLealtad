import { LoyaltyCard } from '../../core/models/loyalty.model';
import { cardNews } from './card-news';

const card = (currentStamps: number, ...rewardIds: string[]): LoyaltyCard => ({
  role: 'customer',
  currentStamps,
  rewards: rewardIds.map((id) => ({ id, title: 'Café gratis' })),
});

describe('cardNews', () => {
  it('avisa cuántos sellos llegaron', () => {
    expect(cardNews(card(2), card(3))).toBe('¡Recibiste 1 sello!');
    expect(cardNews(card(2), card(4))).toBe('¡Recibiste 2 sellos!');
  });

  it('avisa del premio aunque el contador haya bajado', () => {
    expect(cardNews(card(4), card(0, 'r1'))).toContain('Ganaste: Café gratis');
  });

  it('calla si nada cambió o si se canjeó un premio', () => {
    expect(cardNews(card(2, 'r1'), card(2, 'r1'))).toBe('');
    expect(cardNews(card(2, 'r1'), card(2))).toBe('');
  });
});

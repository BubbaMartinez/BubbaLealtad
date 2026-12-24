import { Business } from './business.model';

export type BusinessRole = 'owner' | 'staff' | 'customer';

export interface Reward {
  id: string;
  title: string;
  redeemCode: string;
}

/** Cupón como lo ve el dueño antes de canjearlo. */
export interface Coupon {
  title: string;
  /** null: todavía disponible. */
  redeemedAt: string | null;
}

export interface RedeemResult {
  rewardTitle: string;
  customerName: string;
}

/** Lo que una persona tiene en un negocio. */
export interface LoyaltyCard {
  /** null: todavía no está vinculada a ese negocio. */
  role: BusinessRole | null;
  currentStamps: number;
  /** Premios ganados que aún no canjea. */
  rewards: Reward[];
}

export type CardBusiness = Pick<
  Business,
  'id' | 'slug' | 'name' | 'logoUrl' | 'themePaletteId' | 'stampsRequired'
>;

/** Un negocio de "Mis tarjetas". */
export interface Membership extends LoyaltyCard {
  role: BusinessRole;
  business: CardBusiness;
  /** Falso para el dueño o cajero que no junta sellos en su propio negocio. */
  isCustomer: boolean;
}

/** Cliente como lo ve el negocio: sin correo ni teléfono. */
export interface Customer {
  name: string;
  code: string;
  currentStamps: number;
}

export interface StampResult {
  customerName: string;
  currentStamps: number;
  stampsRequired: number;
  rewardsIssued: number;
}

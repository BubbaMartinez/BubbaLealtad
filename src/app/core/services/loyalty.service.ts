import { inject, Injectable } from '@angular/core';
import { ThemePaletteId } from '../config/theme-palettes.config';
import {
  BusinessRole,
  Customer,
  LoyaltyCard,
  Membership,
  Reward,
  StampResult,
} from '../models/loyalty.model';
import { SupabaseService } from './supabase.service';

/** search_customers() devuelve como máximo esta cantidad. */
const SEARCH_LIMIT = 50;

interface CardRow {
  loyalty_cards: { current_stamps: number }[];
  rewards: { id: string; reward_title: string }[];
}

interface MembershipRow {
  role: BusinessRole;
  businesses: CardRow & {
    id: string;
    slug: string;
    name: string;
    theme_palette_id: ThemePaletteId;
    stamps_required: number;
  };
}

interface CustomerRow {
  name: string;
  customer_qr_code: string;
  current_stamps: number;
}

interface StampResultRow {
  customer_name: string;
  current_stamps: number;
  stamps_required: number;
  rewards_issued: number;
}

/** Tarjetas y sellos. Los permisos y los saldos los decide la base de datos. */
@Injectable({ providedIn: 'root' })
export class LoyaltyService {
  private readonly supabase = inject(SupabaseService);

  /**
   * Tarjeta de la persona en un negocio. Filtra por user_id porque el dueño
   * tiene permiso de leer las tarjetas de todos sus clientes.
   */
  async loadCard(businessId: string, userId: string): Promise<LoyaltyCard> {
    const { data, error } = await this.supabase.client
      .from('businesses')
      .select(
        'business_memberships(role), loyalty_cards(current_stamps), rewards(id, reward_title)',
      )
      .eq('id', businessId)
      .eq('business_memberships.user_id', userId)
      .eq('loyalty_cards.user_id', userId)
      .eq('rewards.user_id', userId)
      .eq('rewards.status', 'available')
      .single<CardRow & { business_memberships: { role: BusinessRole }[] }>();
    if (error) throw error;
    return {
      role: data.business_memberships[0]?.role ?? null,
      currentStamps: data.loyalty_cards[0]?.current_stamps ?? 0,
      rewards: data.rewards.map(toReward),
    };
  }

  /** Vincula a la persona como cliente. Si ya tenía un rol, no lo cambia. */
  async join(businessId: string, userId: string): Promise<void> {
    const { error } = await this.supabase.client
      .from('business_memberships')
      .upsert(
        { business_id: businessId, user_id: userId, role: 'customer' },
        { onConflict: 'business_id,user_id', ignoreDuplicates: true },
      );
    if (error) throw error;
  }

  /** Negocios donde la persona es cliente, dueña o cajera. */
  async listMemberships(userId: string): Promise<Membership[]> {
    const { data, error } = await this.supabase.client
      .from('business_memberships')
      .select(
        'role, businesses(id, slug, name, theme_palette_id, stamps_required, ' +
          'loyalty_cards(current_stamps), rewards(id, reward_title))',
      )
      .eq('user_id', userId)
      .eq('businesses.loyalty_cards.user_id', userId)
      .eq('businesses.rewards.user_id', userId)
      .eq('businesses.rewards.status', 'available')
      .overrideTypes<MembershipRow[], { merge: false }>();
    if (error) throw error;
    return data
      .map(({ role, businesses: row }) => ({
        role,
        isCustomer: role === 'customer' || row.loyalty_cards.length > 0,
        currentStamps: row.loyalty_cards[0]?.current_stamps ?? 0,
        rewards: row.rewards.map(toReward),
        business: {
          id: row.id,
          slug: row.slug,
          name: row.name,
          themePaletteId: row.theme_palette_id,
          stampsRequired: row.stamps_required,
        },
      }))
      .sort((a, b) => a.business.name.localeCompare(b.business.name, 'es'));
  }

  /** ¿Puede dar sellos en ese negocio? */
  async isOperator(slug: string, userId: string): Promise<boolean> {
    const { data, error } = await this.supabase.client
      .from('business_memberships')
      .select('role, businesses!inner(slug)')
      .eq('user_id', userId)
      .eq('businesses.slug', slug.toLowerCase())
      .in('role', ['owner', 'staff']);
    if (error) throw error;
    return data.length > 0;
  }

  /** Busca por nombre o código entre los clientes del negocio. */
  async searchCustomers(businessId: string, query: string): Promise<Customer[]> {
    const all = await this.fetchCustomers(businessId, '');
    // La base de datos distingue acentos: con la lista completa se filtra aquí,
    // para que "maria" encuentre a "María".
    if (all.length < SEARCH_LIMIT) {
      const wanted = fold(query);
      const code = wanted.replace(/[^a-z0-9]/g, '');
      return all.filter(
        (c) => fold(c.name).includes(wanted) || (code !== '' && c.code.toLowerCase() === code),
      );
    }
    return query.trim() ? this.fetchCustomers(businessId, query) : all;
  }

  /** Cliente con ese código, o null si aún no está vinculado al negocio. */
  async findCustomer(businessId: string, code: string): Promise<Customer | null> {
    const found = await this.fetchCustomers(businessId, code);
    return found.find((customer) => customer.code === code) ?? null;
  }

  /** Da los sellos. Si es la primera visita, la base de datos vincula al cliente. */
  async grantStamps(businessId: string, code: string, stamps: number): Promise<StampResult> {
    const { data, error } = await this.supabase.client.rpc('grant_stamps', {
      p_business_id: businessId,
      p_customer_qr: code,
      p_stamps_to_add: stamps,
    });
    if (error) throw error;
    const row = data as StampResultRow;
    return {
      customerName: row.customer_name,
      currentStamps: row.current_stamps,
      stampsRequired: row.stamps_required,
      rewardsIssued: row.rewards_issued,
    };
  }

  private async fetchCustomers(businessId: string, query: string): Promise<Customer[]> {
    const { data, error } = await this.supabase.client.rpc('search_customers', {
      p_business_id: businessId,
      p_query: query,
    });
    if (error) throw error;
    return (data as CustomerRow[]).map((row) => ({
      name: row.name,
      code: row.customer_qr_code,
      currentStamps: row.current_stamps,
    }));
  }
}

function toReward(row: { id: string; reward_title: string }): Reward {
  return { id: row.id, title: row.reward_title };
}

/** Minúsculas y sin acentos, para comparar nombres. */
function fold(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

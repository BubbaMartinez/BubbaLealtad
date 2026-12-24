import { inject, Injectable } from '@angular/core';
import { Business } from '../models/business.model';
import { requireRow } from '../require-row';
import { ImageStorageService } from './image-storage.service';
import { SupabaseService } from './supabase.service';

/** Lo que el dueño puede cambiar de su negocio: todo menos su plan y su liga. */
export type Brand = Omit<Business, 'id' | 'slug' | 'planStatus'>;

/** Marca, premio y datos públicos del negocio. Los permisos los decide la base de datos. */
@Injectable({ providedIn: 'root' })
export class BrandService {
  private readonly supabase = inject(SupabaseService);
  private readonly images = inject(ImageStorageService);

  async save(businessId: string, brand: Brand): Promise<void> {
    const { data, error } = await this.supabase.client
      .from('businesses')
      .update({
        name: brand.name,
        slogan: brand.slogan,
        opening_hours: brand.openingHours,
        logo_url: brand.logoUrl,
        whatsapp_link: brand.whatsappLink,
        location_url: brand.locationUrl,
        theme_palette_id: brand.themePaletteId,
        stamps_required: brand.stampsRequired,
        reward_title: brand.rewardTitle,
        reward_description: brand.rewardDescription,
      })
      .eq('id', businessId)
      .select('id');
    if (error) throw error;
    requireRow(data);
  }

  uploadLogo(businessId: string, logo: Blob): Promise<string> {
    return this.images.upload(logoPath(businessId), logo);
  }

  removeLogo(businessId: string): Promise<void> {
    return this.images.remove(logoPath(businessId));
  }
}

function logoPath(businessId: string): string {
  return `businesses/${businessId}/logo.webp`;
}

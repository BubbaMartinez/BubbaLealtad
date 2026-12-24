import { inject, Injectable } from '@angular/core';
import {
  Announcement,
  AnnouncementCategory,
  AnnouncementDraft,
} from '../models/announcement.model';
import { SupabaseService } from './supabase.service';

const COLUMNS =
  'id, title, body, category, image_url, expires_at, is_active, is_featured, created_at';
const BUCKET = 'business-assets';

interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  image_url: string | null;
  expires_at: string | null;
  is_active: boolean;
  is_featured: boolean;
  created_at: string;
}

/** Promociones y avisos. Quién puede publicar lo decide la base de datos. */
@Injectable({ providedIn: 'root' })
export class AnnouncementService {
  private readonly supabase = inject(SupabaseService);

  /**
   * Lo que ve el cliente. Filtra aunque la base de datos ya lo haga, porque al
   * dueño sí le devuelve lo pausado y lo vencido.
   */
  async listVisible(businessId: string): Promise<Announcement[]> {
    const { data, error } = await this.select(businessId)
      .eq('is_active', true)
      .or('expires_at.is.null,expires_at.gt.now')
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false })
      .overrideTypes<AnnouncementRow[], { merge: false }>();
    if (error) throw error;
    return data.map(toAnnouncement);
  }

  /** Todo lo del negocio, también lo pausado y lo vencido. */
  async listAll(businessId: string): Promise<Announcement[]> {
    const { data, error } = await this.select(businessId)
      .order('created_at', { ascending: false })
      .overrideTypes<AnnouncementRow[], { merge: false }>();
    if (error) throw error;
    return data.map(toAnnouncement);
  }

  async find(businessId: string, id: string): Promise<Announcement | null> {
    const { data, error } = await this.select(businessId)
      .eq('id', id)
      .maybeSingle<AnnouncementRow>();
    if (error) throw error;
    return data && toAnnouncement(data);
  }

  async create(businessId: string, id: string, draft: AnnouncementDraft): Promise<void> {
    const { error } = await this.supabase.client
      .from('announcements')
      .insert({ id, business_id: businessId, ...toRow(draft) });
    // Ya existe: un intento anterior sí se guardó, aunque se perdió la respuesta.
    if (error?.code === '23505') return this.update(id, draft);
    if (error) throw error;
  }

  async update(id: string, draft: AnnouncementDraft): Promise<void> {
    await this.patch(id, toRow(draft));
  }

  async setActive(id: string, isActive: boolean): Promise<void> {
    await this.patch(id, { is_active: isActive });
  }

  async setFeatured(id: string, isFeatured: boolean): Promise<void> {
    await this.patch(id, { is_featured: isFeatured });
  }

  async remove(businessId: string, announcement: Announcement): Promise<void> {
    const { data, error } = await this.supabase.client
      .from('announcements')
      .delete()
      .eq('id', announcement.id)
      .select('id');
    if (error) throw error;
    requireRow(data);
    if (announcement.imageUrl) await this.removeImage(businessId, announcement.id);
  }

  /** Sube la imagen ya comprimida y devuelve su dirección pública. */
  async uploadImage(businessId: string, id: string, image: Blob): Promise<string> {
    const files = this.supabase.client.storage.from(BUCKET);
    const path = imagePath(businessId, id);
    const { error } = await files.upload(path, image, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: true,
    });
    if (error) throw error;
    // La ruta no cambia al reemplazar la imagen; la versión evita ver la anterior.
    return `${files.getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
  }

  /** Si falla, solo queda un archivo que ya nadie muestra. */
  async removeImage(businessId: string, id: string): Promise<void> {
    const { error } = await this.supabase.client.storage
      .from(BUCKET)
      .remove([imagePath(businessId, id)]);
    if (error) console.warn('No se borró la imagen', error);
  }

  private select(businessId: string) {
    return this.supabase.client.from('announcements').select(COLUMNS).eq('business_id', businessId);
  }

  private async patch(id: string, changes: Partial<AnnouncementRow>): Promise<void> {
    const { data, error } = await this.supabase.client
      .from('announcements')
      .update(changes)
      .eq('id', id)
      .select('id');
    if (error) throw error;
    requireRow(data);
  }
}

/** Sin permiso, la base de datos no da error: simplemente no cambia ninguna fila. */
function requireRow(rows: unknown[]): void {
  if (!rows.length) throw { code: 'no_rows', message: 'announcement_not_changed' };
}

function imagePath(businessId: string, id: string): string {
  return `businesses/${businessId}/announcements/${id}.webp`;
}

function toRow(draft: AnnouncementDraft) {
  return {
    title: draft.title,
    body: draft.body,
    category: draft.category,
    image_url: draft.imageUrl,
    expires_at: draft.expiresAt?.toISOString() ?? null,
  };
}

function toAnnouncement(row: AnnouncementRow): Announcement {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    category: row.category,
    imageUrl: row.image_url,
    expiresAt: row.expires_at ? new Date(row.expires_at) : null,
    isActive: row.is_active,
    isFeatured: row.is_featured,
    createdAt: new Date(row.created_at),
  };
}

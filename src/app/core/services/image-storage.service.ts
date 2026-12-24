import { inject, Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';

const BUCKET = 'business-assets';

/** Imágenes públicas de los negocios. Qué rutas acepta lo decide la base de datos. */
@Injectable({ providedIn: 'root' })
export class ImageStorageService {
  private readonly supabase = inject(SupabaseService);

  /** Sube la imagen ya comprimida y devuelve su dirección pública. */
  async upload(path: string, image: Blob): Promise<string> {
    const files = this.supabase.client.storage.from(BUCKET);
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
  async remove(path: string): Promise<void> {
    const { error } = await this.supabase.client.storage.from(BUCKET).remove([path]);
    if (error) console.warn('No se borró la imagen', error);
  }
}

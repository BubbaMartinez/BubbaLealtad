export type AnnouncementCategory = 'promocion' | 'aviso' | 'nuevo';

export const ANNOUNCEMENT_CATEGORIES: { id: AnnouncementCategory; name: string }[] = [
  { id: 'promocion', name: 'Promoción' },
  { id: 'aviso', name: 'Aviso' },
  { id: 'nuevo', name: 'Nuevo' },
];

/** Promoción o aviso de un negocio. */
export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  imageUrl: string | null;
  /** null: no vence. */
  expiresAt: Date | null;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: Date;
}

/** Lo que se escribe en el formulario. */
export type AnnouncementDraft = Pick<
  Announcement,
  'title' | 'body' | 'category' | 'imageUrl' | 'expiresAt'
>;

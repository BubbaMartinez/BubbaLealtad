import {
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  resource,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { compressImage } from '../../../core/compress-image';
import { endOfDay, toDateInput } from '../../../core/dates';
import {
  ANNOUNCEMENT_CATEGORIES,
  AnnouncementCategory,
} from '../../../core/models/announcement.model';
import { Business } from '../../../core/models/business.model';
import { AnnouncementService } from '../../../core/services/announcement.service';
import { promoErrorMessage } from '../promo-error-message';

interface PromoFields {
  category: AnnouncementCategory;
  title: string;
  body: string;
  /** Valor del <input type="date">. */
  expires: string;
}

/** Publicar o editar una promoción o aviso (RF-07). */
@Component({
  imports: [RouterLink],
  selector: 'app-promo-form',
  templateUrl: './promo-form.html',
})
export class PromoForm {
  private readonly announcements = inject(AnnouncementService);
  private readonly router = inject(Router);
  readonly business = input.required<Business>();
  /** Viene de la ruta. Sin id es una publicación nueva. */
  readonly id = input<string>();

  protected readonly categories = ANNOUNCEMENT_CATEGORIES;
  protected readonly today = toDateInput(new Date());
  /** Fijo mientras el formulario está abierto: reintentar no duplica la publicación. */
  private readonly newId = crypto.randomUUID();

  protected readonly saved = resource({
    params: () => {
      const id = this.id();
      return id ? { businessId: this.business().id, id } : undefined;
    },
    loader: ({ params }) => this.announcements.find(params.businessId, params.id),
  });
  private readonly original = computed(() =>
    this.saved.hasValue() ? this.saved.value() : undefined,
  );

  protected readonly form = linkedSignal<PromoFields>(() => {
    const promo = this.original();
    return {
      category: promo?.category ?? 'promocion',
      title: promo?.title ?? '',
      body: promo?.body ?? '',
      expires: promo?.expiresAt ? toDateInput(promo.expiresAt) : '',
    };
  });
  /** La imagen ya publicada (texto), una nueva por subir (Blob) o ninguna. */
  private readonly image = linkedSignal<string | Blob | null>(
    () => this.original()?.imageUrl ?? null,
  );
  protected readonly preview = signal<string | null>(null);

  protected readonly preparing = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    effect((onCleanup) => {
      const image = this.image();
      if (!(image instanceof Blob)) return this.preview.set(image);
      const url = URL.createObjectURL(image);
      this.preview.set(url);
      onCleanup(() => URL.revokeObjectURL(url));
    });
  }

  protected set(changes: Partial<PromoFields>): void {
    this.form.update((form) => ({ ...form, ...changes }));
  }

  protected async chooseImage(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    // Vaciarlo permite volver a elegir la misma foto.
    input.value = '';
    if (!file) return;
    this.preparing.set(true);
    this.error.set('');
    try {
      this.image.set(await compressImage(file));
    } catch (error) {
      console.error('No se pudo preparar la imagen', error);
      this.error.set('No pudimos usar esa imagen. Prueba con otra foto o una captura de pantalla.');
    } finally {
      this.preparing.set(false);
    }
  }

  protected clearImage(): void {
    this.image.set(null);
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy() || this.preparing()) return;
    const { category, expires } = this.form();
    const title = this.form().title.trim();
    const body = this.form().body.trim();
    if (!title || !body) {
      this.error.set('Escribe el título y el mensaje.');
      return;
    }

    this.busy.set(true);
    this.error.set('');
    const businessId = this.business().id;
    const original = this.original();
    const id = original?.id ?? this.newId;
    try {
      const image = this.image();
      const imageUrl =
        image instanceof Blob ? await this.announcements.uploadImage(businessId, id, image) : image;
      const draft = { category, title, body, expiresAt: endOfDay(expires), imageUrl };
      if (original) {
        await this.announcements.update(id, draft);
        if (original.imageUrl && !imageUrl) await this.announcements.removeImage(businessId, id);
      } else {
        await this.announcements.create(businessId, id, draft);
      }
      await this.router.navigate(['/', this.business().slug, 'admin', 'promos'], {
        replaceUrl: true,
      });
    } catch (error) {
      console.error('No se guardó la publicación', error);
      this.error.set(promoErrorMessage(error as { code?: string; statusCode?: string }));
    } finally {
      this.busy.set(false);
    }
  }
}

import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { compressCanvas, loadImage } from '../../core/compress-image';
import { locationLink, locationText, phoneFromLink, whatsappLink } from '../../core/contact-links';
import { Business } from '../../core/models/business.model';
import { BrandService } from '../../core/services/brand.service';
import { ThemeService } from '../../core/services/theme.service';
import { BusinessLogo } from '../../shared/components/business-logo';
import { PalettePicker } from '../../shared/components/palette-picker';
import { brandErrorMessage } from './brand-error-message';
import { LogoCropper } from './logo-cropper/logo-cropper';

/** El dueño edita su logo, colores, premio y datos públicos (RF-03 y RF-14 a RF-16). */
@Component({
  imports: [BusinessLogo, LogoCropper, PalettePicker, RouterLink],
  selector: 'app-brand-form',
  templateUrl: './brand-form.html',
})
export class BrandForm {
  private readonly brand = inject(BrandService);
  private readonly theme = inject(ThemeService);
  readonly business = input.required<Business>();

  protected readonly form = linkedSignal(() => toForm(this.business()));
  /** El logo publicado (texto), uno nuevo por subir (Blob) o ninguno. */
  private readonly logo = linkedSignal<string | Blob | null>(() => this.business().logoUrl);
  private readonly savedLogo = linkedSignal(() => this.business().logoUrl);
  protected readonly logoPreview = signal<string | null>(null);
  /** Imagen elegida que todavía se está recortando. */
  protected readonly cropping = signal<HTMLImageElement | null>(null);

  private readonly savedGoal = linkedSignal(() => this.business().stampsRequired);
  protected readonly goalChanged = computed(() => this.form().stampsRequired !== this.savedGoal());

  protected readonly preparing = signal(false);
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal('');

  constructor() {
    effect((onCleanup) => {
      const logo = this.logo();
      if (!(logo instanceof Blob)) return this.logoPreview.set(logo);
      const url = URL.createObjectURL(logo);
      this.logoPreview.set(url);
      onCleanup(() => URL.revokeObjectURL(url));
    });
    // Al elegir colores cambia toda la página. Cada pantalla aplica los suyos al
    // abrirse, así que salir sin guardar no deja los de prueba.
    effect(() =>
      this.theme.apply({ ...this.business(), themePaletteId: this.form().themePaletteId }),
    );
  }

  protected set(changes: Partial<ReturnType<typeof toForm>>): void {
    this.form.update((form) => ({ ...form, ...changes }));
    this.saved.set(false);
  }

  protected async chooseLogo(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    // Vaciarlo permite volver a elegir la misma foto.
    input.value = '';
    if (!file) return;
    await this.prepare(async () => {
      const image = await loadImage(file);
      // Un SVG sin medidas no se puede recortar.
      if (!image.naturalWidth || !image.naturalHeight) throw new Error('Imagen sin medidas');
      this.cropping.set(image);
    });
  }

  protected async useCrop(canvas: HTMLCanvasElement): Promise<void> {
    await this.prepare(async () => {
      this.logo.set(await compressCanvas(canvas));
      this.cropping.set(null);
    });
  }

  protected clearLogo(): void {
    this.logo.set(null);
    this.saved.set(false);
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy() || this.preparing() || this.cropping()) return;
    const { phone, location, ...form } = this.form();
    const whatsapp = whatsappLink(phone);
    this.saved.set(false);
    if (phone.trim() && !whatsapp) {
      this.error.set('Escribe el WhatsApp con sus 10 dígitos.');
      return;
    }

    this.busy.set(true);
    this.error.set('');
    const { id } = this.business();
    try {
      const logo = this.logo();
      const logoUrl = logo instanceof Blob ? await this.brand.uploadLogo(id, logo) : logo;
      await this.brand.save(id, {
        name: form.name.trim(),
        slogan: form.slogan.trim() || null,
        openingHours: form.openingHours.trim() || null,
        logoUrl,
        whatsappLink: whatsapp,
        locationUrl: locationLink(location),
        themePaletteId: form.themePaletteId,
        stampsRequired: form.stampsRequired,
        rewardTitle: form.rewardTitle.trim(),
        rewardDescription: form.rewardDescription.trim() || null,
      });
      if (this.savedLogo() && !logoUrl) await this.brand.removeLogo(id);
      this.logo.set(logoUrl);
      this.savedLogo.set(logoUrl);
      this.savedGoal.set(form.stampsRequired);
      this.saved.set(true);
    } catch (error) {
      console.error('No se guardó la marca', error);
      this.error.set(brandErrorMessage(error as { code?: string; statusCode?: string }));
    } finally {
      this.busy.set(false);
    }
  }

  private async prepare(work: () => Promise<void>): Promise<void> {
    this.preparing.set(true);
    this.saved.set(false);
    this.error.set('');
    try {
      await work();
    } catch (error) {
      console.error('No se pudo preparar el logo', error);
      this.error.set('No pudimos usar esa imagen. Prueba con otra foto o una captura de pantalla.');
    } finally {
      this.preparing.set(false);
    }
  }
}

function toForm(business: Business) {
  return {
    name: business.name,
    slogan: business.slogan ?? '',
    openingHours: business.openingHours ?? '',
    phone: phoneFromLink(business.whatsappLink),
    location: locationText(business.locationUrl),
    themePaletteId: business.themePaletteId,
    stampsRequired: business.stampsRequired,
    rewardTitle: business.rewardTitle,
    rewardDescription: business.rewardDescription ?? '',
  };
}

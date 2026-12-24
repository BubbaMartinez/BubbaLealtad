import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  BUSINESS_TEMPLATES,
  BusinessTemplate,
} from '../../../core/config/business-templates.config';
import { THEME_PALETTES } from '../../../core/config/theme-palettes.config';
import { BusinessAdminService, NewBusiness } from '../../../core/services/business-admin.service';
import { ThemeService } from '../../../core/services/theme.service';
import { createErrorMessage } from './create-error-message';
import { slugify } from './slugify';

/** Alta de un negocio (RF-17). Al terminar abre su QR de mostrador. */
@Component({
  imports: [RouterLink],
  selector: 'app-business-form',
  templateUrl: './business-form.html',
})
export class BusinessForm {
  private readonly admin = inject(BusinessAdminService);
  private readonly router = inject(Router);

  protected readonly templates = BUSINESS_TEMPLATES;
  protected readonly palettes = THEME_PALETTES;
  protected readonly host = location.host;

  protected readonly template = signal(BUSINESS_TEMPLATES[0]);
  protected readonly form = signal<NewBusiness>({
    name: '',
    slug: '',
    ownerEmail: '',
    ...suggestions(BUSINESS_TEMPLATES[0]),
  });
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  /** Mientras no se escriba la liga a mano, sigue al nombre. */
  private slugEdited = false;

  constructor() {
    inject(ThemeService).reset();
  }

  protected set(changes: Partial<NewBusiness>): void {
    this.form.update((form) => ({ ...form, ...changes }));
  }

  protected setTemplate(template: BusinessTemplate): void {
    this.template.set(template);
    this.set(suggestions(template));
  }

  protected setName(name: string): void {
    this.set(this.slugEdited ? { name } : { name, slug: slugify(name) });
  }

  /** Se corrige al salir del campo, para no estorbar mientras se escribe. */
  protected setSlug(slug: string): void {
    this.slugEdited = slug.trim() !== '';
    this.set({ slug: slugify(slug || this.form().name) });
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const { slug } = this.form();
      await this.admin.create(this.form());
      await this.router.navigate(['/', slug, 'qr'], { replaceUrl: true });
    } catch (error) {
      console.error('No se pudo crear el negocio', error);
      this.error.set(createErrorMessage(error as { code?: string; message?: string }));
    } finally {
      this.busy.set(false);
    }
  }
}

function suggestions(template: BusinessTemplate) {
  const { themePaletteId, stampsRequired, rewardTitle, rewardDescription } = template;
  return { themePaletteId, stampsRequired, rewardTitle, rewardDescription };
}

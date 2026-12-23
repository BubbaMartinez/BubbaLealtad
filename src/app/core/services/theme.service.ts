import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { Business } from '../models/business.model';

/** Aplica la marca de un negocio a toda la página. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);

  apply(business: Business): void {
    this.document.documentElement.setAttribute('data-theme', business.themePaletteId);
    this.title.setTitle(business.name);
    this.syncBrowserColor();
  }

  /** Regresa a los colores de la plataforma. */
  reset(): void {
    this.document.documentElement.removeAttribute('data-theme');
    this.syncBrowserColor();
  }

  /** Pinta la barra del navegador móvil con el color principal de la paleta. */
  private syncBrowserColor(): void {
    const color = getComputedStyle(this.document.documentElement)
      .getPropertyValue('--color-primary')
      .trim();
    if (color) this.meta.updateTag({ name: 'theme-color', content: color });
  }
}

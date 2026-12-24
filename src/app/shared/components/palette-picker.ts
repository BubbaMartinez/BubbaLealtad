import { Component, input, output } from '@angular/core';
import { THEME_PALETTES, ThemePaletteId } from '../../core/config/theme-palettes.config';

/** Catálogo de colores (RF-14). */
@Component({
  selector: 'app-palette-picker',
  template: `
    <fieldset>
      <legend class="mb-2 font-semibold">Colores</legend>
      <div class="grid grid-cols-2 gap-2">
        @for (palette of palettes; track palette.id) {
          <label class="chip justify-start">
            <input
              class="sr-only"
              type="radio"
              name="palette"
              [checked]="selected() === palette.id"
              (change)="picked.emit(palette.id)"
            />
            <span
              aria-hidden="true"
              class="flex shrink-0 overflow-hidden rounded-full"
              [attr.data-theme]="palette.id"
            >
              <span class="h-6 w-3 bg-primary"></span>
              <span class="h-6 w-3 bg-accent"></span>
            </span>
            {{ palette.name }}
          </label>
        }
      </div>
    </fieldset>
  `,
})
export class PalettePicker {
  readonly selected = input.required<ThemePaletteId>();
  readonly picked = output<ThemePaletteId>();
  protected readonly palettes = THEME_PALETTES;
}

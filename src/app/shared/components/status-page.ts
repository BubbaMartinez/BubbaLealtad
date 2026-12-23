import { Component, inject, input } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';

/** Página de aviso a pantalla completa. Los textos llegan desde la ruta. */
@Component({
  selector: 'app-status-page',
  template: `
    <main class="mx-auto grid min-h-dvh max-w-md content-center gap-3 p-6">
      <h1 class="text-2xl font-bold text-balance">{{ heading() }}</h1>
      <p class="text-muted">{{ message() }}</p>
    </main>
  `,
})
export class StatusPage {
  readonly heading = input.required<string>();
  readonly message = input.required<string>();

  constructor() {
    inject(ThemeService).reset();
  }
}

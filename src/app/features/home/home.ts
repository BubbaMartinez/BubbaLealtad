import { Component, inject } from '@angular/core';
import { SupabaseService } from '../../core/services/supabase.service';
import { ThemeService } from '../../core/services/theme.service';

/** Portada provisional. La reemplaza "Mis Tarjetas" en el paso 7. */
@Component({
  selector: 'app-home',
  template: `
    <main class="mx-auto grid min-h-dvh max-w-md content-center gap-3 p-6">
      <h1 class="text-3xl font-bold">Lealtad</h1>
      @if (isConfigured) {
        <p class="text-muted">Escanea el QR de un negocio para abrir tu tarjeta de sellos.</p>
      } @else {
        <p class="text-muted">
          Falta conectar Supabase. Sigue el paso 3 del README y agrega la URL y la llave pública en
          src/environments.
        </p>
      }
    </main>
  `,
})
export class Home {
  protected readonly isConfigured = inject(SupabaseService).isConfigured;

  constructor() {
    inject(ThemeService).reset();
  }
}

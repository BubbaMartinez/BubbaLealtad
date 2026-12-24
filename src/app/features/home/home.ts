import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SupabaseService } from '../../core/services/supabase.service';
import { ThemeService } from '../../core/services/theme.service';

/** Portada para visitantes. Quien ya entró va directo a "Mis tarjetas". */
@Component({
  imports: [RouterLink],
  selector: 'app-home',
  template: `
    <main class="mx-auto grid min-h-dvh max-w-md content-center gap-3 p-6">
      <h1 class="text-3xl font-bold">Lealtad</h1>
      @if (isConfigured) {
        <p class="text-muted">
          Todas tus tarjetas de sellos en un solo lugar. Escanea el QR de un negocio con la cámara
          de tu celular para abrir la tuya.
        </p>
        <a routerLink="/login" class="btn btn-primary">Entrar</a>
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

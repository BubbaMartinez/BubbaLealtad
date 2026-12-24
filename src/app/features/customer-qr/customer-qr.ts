import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { CodeCard } from '../../shared/components/code-card';

/** QR personal del cliente, sin importar el negocio (RF-01). */
@Component({
  imports: [CodeCard, RouterLink],
  selector: 'app-customer-qr',
  template: `
    <main class="mx-auto grid max-w-md gap-5 p-6">
      <a routerLink="/wallet" class="justify-self-start py-2 font-semibold underline">
        Mis tarjetas
      </a>
      <h1 class="text-3xl font-bold">Mi QR</h1>
      <p class="text-muted">
        Muéstralo en el mostrador para recibir tus sellos. Sirve en todos los negocios.
      </p>
      @if (auth.profile.hasValue()) {
        <app-code-card kind="customer" [code]="auth.profile.value().customerQrCode" />
      } @else if (auth.profile.error()) {
        <p role="alert">No pudimos cargar tu QR. Revisa tu conexión a internet.</p>
        <button type="button" class="btn btn-quiet" (click)="auth.profile.reload()">
          Reintentar
        </button>
      } @else {
        <p role="status" class="text-muted">Cargando tu QR…</p>
      }
    </main>
  `,
})
export class CustomerQr {
  protected readonly auth = inject(AuthService);

  constructor() {
    inject(ThemeService).reset();
  }
}

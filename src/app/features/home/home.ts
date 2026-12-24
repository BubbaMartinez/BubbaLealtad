import { Component, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { BusinessAdminService } from '../../core/services/business-admin.service';
import { SupabaseService } from '../../core/services/supabase.service';
import { ThemeService } from '../../core/services/theme.service';

/** Portada provisional. La reemplaza "Mis Tarjetas" en el paso 7. */
@Component({
  imports: [RouterLink],
  selector: 'app-home',
  template: `
    <main class="mx-auto grid min-h-dvh max-w-md content-center gap-3 p-6">
      <h1 class="text-3xl font-bold">Lealtad</h1>
      @if (isConfigured) {
        <p class="text-muted">Escanea el QR de un negocio para abrir tu tarjeta de sellos.</p>
        @if (auth.userId()) {
          @if (auth.profile.hasValue()) {
            <p>
              Entraste como {{ auth.profile.value().name || auth.profile.value().emailOrPhone }}.
            </p>
            @if (auth.profile.value().globalRole === 'super_admin') {
              <a routerLink="/super-admin" class="btn btn-primary">Administrar negocios</a>
            }
          }
          @if (owned.hasValue()) {
            @for (business of owned.value(); track business.slug) {
              <a [routerLink]="['/', business.slug, 'qr']" class="btn btn-quiet">
                QR de {{ business.name }}
              </a>
            }
          }
          <button type="button" class="btn btn-quiet" (click)="auth.signOut()">
            Cerrar sesión
          </button>
        } @else if (auth.userId() === null) {
          <a routerLink="/login" class="btn btn-primary">Entrar</a>
        }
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
  protected readonly auth = inject(AuthService);
  protected readonly isConfigured = inject(SupabaseService).isConfigured;
  private readonly businesses = inject(BusinessAdminService);
  protected readonly owned = resource({
    params: () => this.auth.userId() ?? undefined,
    loader: ({ params: userId }) => this.businesses.listOwned(userId),
  });

  constructor() {
    inject(ThemeService).reset();
  }
}

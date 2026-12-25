import { Component, computed, inject, input, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Business } from '../../core/models/business.model';
import { AuthService } from '../../core/services/auth.service';
import { drawPoster } from './draw-poster';

/**
 * Cartel con el QR de mostrador (RF-16). No pide permiso para verse porque solo
 * contiene datos públicos: el logo, el nombre, el premio y la liga del negocio.
 */
@Component({
  imports: [RouterLink],
  selector: 'app-qr-poster',
  template: `
    <main class="mx-auto grid max-w-md gap-4 p-6 print:max-w-none print:p-0">
      <div class="grid gap-2 print:hidden">
        @if (isSuperAdmin()) {
          <a routerLink="/super-admin" class="justify-self-start py-2 font-semibold underline">
            Negocios
          </a>
        }
        <h1 class="text-3xl font-bold text-balance wrap-anywhere">QR de {{ business().name }}</h1>
        <p class="text-muted">Imprímelo y ponlo en el mostrador. Abre esta liga:</p>
        <a [routerLink]="['/', business().slug]" class="py-2 font-semibold break-all underline">
          {{ url() }}
        </a>
      </div>

      @if (logo.error()) {
        <p role="alert" class="print:hidden">
          No pudimos cargar el logo, así que este cartel salió sin él.
          <button type="button" class="py-2 font-semibold underline" (click)="logo.reload()">
            Reintentar
          </button>
        </p>
      }
      @if (image(); as src) {
        <img
          [src]="src"
          [alt]="'Cartel con el código QR que abre ' + url()"
          width="1240"
          height="1754"
          class="h-auto w-full rounded-2xl print:h-screen print:rounded-none print:object-contain"
        />

        <div class="grid gap-3 print:hidden">
          <a [href]="src" [download]="fileName()" class="btn btn-primary">Descargar imagen</a>
          @if (canShare) {
            <button type="button" class="btn btn-quiet" (click)="share()">Compartir</button>
          }
          <button type="button" class="btn btn-quiet" (click)="print()">Imprimir</button>
          <p role="alert" class="font-semibold empty:hidden">{{ error() }}</p>
        </div>
      } @else {
        <p role="status" class="text-muted">Preparando el cartel…</p>
      }
    </main>
  `,
  styles: `
    @page {
      margin: 0;
    }
  `,
})
export class QrPoster {
  private readonly auth = inject(AuthService);
  readonly business = input.required<Business>();

  protected readonly canShare = canShareFiles();
  protected readonly error = signal('');
  protected readonly isSuperAdmin = computed(
    () => this.auth.profile.hasValue() && this.auth.profile.value().globalRole === 'super_admin',
  );
  protected readonly url = computed(() => `${location.origin}/${this.business().slug}`);
  protected readonly fileName = computed(() => `qr-${this.business().slug}.png`);

  protected readonly logo = resource({
    params: () => this.business().logoUrl ?? undefined,
    loader: ({ params: url }) => loadLogo(url),
  });

  /** null mientras carga el logo. Si no se pudo cargar, el cartel sale sin él. */
  private readonly canvas = computed(() => {
    if (this.logo.isLoading()) return null;
    const business = this.business();
    // La ruta ya aplicó la paleta del negocio a toda la página.
    const style = getComputedStyle(document.documentElement);
    return drawPoster({
      name: business.name,
      headline: `Junta ${business.stampsRequired} sellos y gana: ${business.rewardTitle}`,
      url: this.url(),
      color: style.getPropertyValue('--color-primary').trim(),
      contrast: style.getPropertyValue('--color-primary-contrast').trim(),
      logo: this.logo.hasValue() ? this.logo.value() : null,
    });
  });
  protected readonly image = computed(() => this.canvas()?.toDataURL('image/png'));

  protected print(): void {
    window.print();
  }

  protected async share(): Promise<void> {
    this.error.set('');
    try {
      const blob = await new Promise<Blob | null>((resolve) => this.canvas()!.toBlob(resolve));
      const file = new File([blob!], this.fileName(), { type: 'image/png' });
      await navigator.share({ files: [file], title: `QR de ${this.business().name}` });
    } catch (error) {
      // AbortError: la persona cerró el menú de compartir.
      if ((error as Error).name === 'AbortError') return;
      console.error('No se pudo compartir el QR', error);
      this.error.set('No pudimos compartirlo. Usa Descargar imagen.');
    }
  }
}

async function loadLogo(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  // Sin esto el navegador no deja exportar un dibujo con una imagen de otro sitio.
  image.crossOrigin = 'anonymous';
  image.src = url;
  await image.decode();
  return image;
}

function canShareFiles(): boolean {
  const sample = new File([''], 'qr.png', { type: 'image/png' });
  return navigator.canShare?.({ files: [sample] }) ?? false;
}

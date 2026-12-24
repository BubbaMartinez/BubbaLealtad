import { afterNextRender, Component, DestroyRef, inject, output, signal } from '@angular/core';
import type { Html5Qrcode } from 'html5-qrcode';

/**
 * Cámara que lee un código QR. Se enciende al mostrarse, así que debe aparecer
 * solo cuando la persona toca "Escanear", y se apaga al quitarla.
 */
@Component({
  selector: 'app-qr-scanner',
  template: `
    @if (error()) {
      <p role="alert" class="rounded-2xl bg-surface p-5 font-semibold">{{ error() }}</p>
    } @else {
      <div class="relative min-h-60 overflow-hidden rounded-2xl bg-black">
        <div id="qr-camera"></div>
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 grid place-items-center"
        >
          <div class="aspect-square w-3/5 rounded-2xl border-4 border-white/90"></div>
        </div>
      </div>
    }
  `,
})
export class QrScanner {
  readonly scanned = output<string>();
  protected readonly error = signal('');
  private destroyed = false;

  constructor() {
    let stop: (() => Promise<void>) | undefined;
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      void stop?.();
    });
    afterNextRender(async () => {
      stop = await this.start();
      // La persona pudo cancelar mientras el teléfono pedía permiso.
      if (this.destroyed) void stop?.();
    });
  }

  private async start(): Promise<(() => Promise<void>) | undefined> {
    try {
      // La librería pesa más que el resto de la app: se descarga al usar la cámara.
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode');
      if (this.destroyed) return undefined;
      const reader: Html5Qrcode = new Html5Qrcode('qr-camera', {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false,
      });
      let last = '';
      await reader.start(
        { facingMode: 'environment' },
        { fps: 10 },
        (text) => {
          // La cámara lee el mismo código varias veces por segundo.
          if (this.destroyed || text === last) return;
          last = text;
          this.scanned.emit(text);
        },
        undefined,
      );
      return async () => {
        await reader.stop();
      };
    } catch (error) {
      console.error('No se pudo usar la cámara', error);
      if (!this.destroyed) this.error.set(cameraErrorMessage(error));
      return undefined;
    }
  }
}

/** html5-qrcode a veces entrega el error del navegador convertido en texto. */
export function cameraErrorMessage(error: unknown): string {
  const text = String(error);
  if (text.includes('NotAllowedError')) {
    return 'La cámara está bloqueada. Permítela en los ajustes del navegador, o busca al cliente por su nombre o código.';
  }
  if (text.includes('NotFoundError')) {
    return 'Este dispositivo no tiene cámara. Busca al cliente por su nombre o código.';
  }
  return 'No pudimos abrir la cámara. Cierra otras apps que la usen, o busca al cliente por su nombre o código.';
}

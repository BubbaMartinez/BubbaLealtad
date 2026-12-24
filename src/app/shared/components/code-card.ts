import { Component, computed, input } from '@angular/core';
import { CodeKind, formatCode, qrText } from '../../core/codes';
import { QrCode } from './qr-code';

/** QR con su código corto: el personal del cliente (RF-01) o el de un premio. */
@Component({
  imports: [QrCode],
  selector: 'app-code-card',
  template: `
    <div class="grid justify-items-center gap-3 text-center">
      <app-qr-code
        class="w-full max-w-64"
        [text]="text()"
        [label]="
          (kind() === 'reward' ? 'QR de tu premio' : 'Tu código QR') +
          '. Código corto: ' +
          shortCode()
        "
      />
      <p class="text-3xl font-bold tracking-wider">{{ shortCode() }}</p>
      <p class="text-sm text-muted">Si la cámara no lo lee, dicta este código.</p>
    </div>
  `,
})
export class CodeCard {
  readonly kind = input.required<CodeKind>();
  readonly code = input.required<string>();
  protected readonly text = computed(() => qrText(this.kind(), this.code()));
  protected readonly shortCode = computed(() => formatCode(this.code()));
}

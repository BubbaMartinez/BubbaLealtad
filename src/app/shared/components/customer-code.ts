import { Component, computed, input } from '@angular/core';
import { customerQrText, formatCustomerCode } from '../../core/customer-code';
import { QrCode } from './qr-code';

/** QR personal y código corto: sirven en cualquier negocio (RF-01). */
@Component({
  imports: [QrCode],
  selector: 'app-customer-code',
  template: `
    <div class="grid justify-items-center gap-3 text-center">
      <app-qr-code
        class="w-full max-w-64"
        [text]="qrText()"
        [label]="'Tu código QR. Código corto: ' + shortCode()"
      />
      <p class="text-3xl font-bold tracking-wider">{{ shortCode() }}</p>
      <p class="text-sm text-muted">Si la cámara no lo lee, dicta este código.</p>
    </div>
  `,
})
export class CustomerCode {
  readonly code = input.required<string>();
  protected readonly qrText = computed(() => customerQrText(this.code()));
  protected readonly shortCode = computed(() => formatCustomerCode(this.code()));
}

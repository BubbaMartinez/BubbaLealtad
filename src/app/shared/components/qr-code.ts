import { Component, computed, input } from '@angular/core';
import { encode } from 'uqr';

/** Código QR en negro sobre blanco, sin importar la paleta: así lo leen mejor las cámaras. */
@Component({
  selector: 'app-qr-code',
  template: `
    <svg
      [attr.viewBox]="'0 0 ' + qr().size + ' ' + qr().size"
      shape-rendering="crispEdges"
      role="img"
      [attr.aria-label]="label()"
      class="block h-auto w-full rounded-xl bg-white"
    >
      <path [attr.d]="qr().path" fill="#000000" />
    </svg>
  `,
})
export class QrCode {
  readonly text = input.required<string>();
  readonly label = input.required<string>();

  protected readonly qr = computed(() => {
    const { data, size } = encode(this.text(), { ecc: 'M', border: 3 });
    const path = data
      .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')))
      .join('');
    return { path, size };
  });
}

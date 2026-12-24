import { Component, input } from '@angular/core';

/** Logo del negocio, o nada si aún no sube uno. El tamaño va en class. */
@Component({
  selector: 'app-business-logo',
  host: {
    class: 'block shrink-0 overflow-hidden rounded-[20%] bg-white',
    '[class.hidden]': '!url()',
  },
  // crossorigin: el cartel del QR dibuja esta misma imagen y, si el navegador la
  // guardara sin permiso de origen, no podría reutilizarla.
  template: `
    @if (url(); as src) {
      <img [src]="src" alt="" crossorigin="anonymous" class="size-full object-cover" />
    }
  `,
})
export class BusinessLogo {
  readonly url = input.required<string | null>();
}

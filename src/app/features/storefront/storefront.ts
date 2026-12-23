import { Component, input } from '@angular/core';
import { Business } from '../../core/models/business.model';

/** Portada provisional del negocio: comprueba que /:slug carga su marca. */
@Component({
  selector: 'app-storefront',
  template: `
    <header class="bg-primary px-6 py-8 text-primary-contrast">
      <div class="mx-auto max-w-md">
        <h1 class="text-3xl font-bold text-balance">{{ business().name }}</h1>
        @if (business().slogan; as slogan) {
          <p class="mt-1">{{ slogan }}</p>
        }
      </div>
    </header>
    <main class="mx-auto max-w-md p-6">
      <section class="rounded-2xl bg-surface p-5">
        <h2 class="text-xl font-bold">{{ business().rewardTitle }}</h2>
        <p class="mt-1 text-muted">Al juntar {{ business().stampsRequired }} sellos.</p>
        @if (business().rewardDescription; as description) {
          <p class="mt-3">{{ description }}</p>
        }
      </section>
    </main>
  `,
})
export class Storefront {
  readonly business = input.required<Business>();
}

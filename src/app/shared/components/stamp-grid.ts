import { Component, computed, input } from '@angular/core';

/** Casillas de la tarjeta: selladas, vacías con su número y la última, del premio. */
@Component({
  selector: 'app-stamp-grid',
  template: `
    <div
      role="img"
      [attr.aria-label]="filled() + ' de ' + required() + ' sellos'"
      class="grid gap-2.5"
      [style.grid-template-columns]="'repeat(' + columns() + ', minmax(0, 1fr))'"
    >
      @for (slot of slots(); track slot.number) {
        @if (slot.stamped) {
          <div class="aspect-square text-accent" [style.rotate.deg]="slot.tilt">
            <svg viewBox="0 0 60 60" fill="none" stroke="currentColor" class="stamp size-full">
              <circle cx="30" cy="30" r="27" stroke-width="3.5" />
              <circle cx="30" cy="30" r="21.5" stroke-width="1.5" stroke-dasharray="2.6 2" />
              <path
                d="M20 31l7 7 13-15"
                stroke-width="4.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
        } @else {
          <div
            class="grid aspect-square place-items-center rounded-full border-2 font-semibold"
            [class]="
              slot.isPrize ? 'border-accent text-text' : 'border-dashed border-muted text-muted'
            "
          >
            @if (slot.isPrize) {
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linejoin="round"
                class="w-1/2"
              >
                <path
                  d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C9 7 7 6 7 4.5S10 2 12 7c2-5 5-4 5-2.5S15 7 12 7z"
                />
              </svg>
            } @else {
              {{ slot.number }}
            }
          </div>
        }
      }
    </div>
  `,
  styles: `
    /* Cada sello nuevo cae sobre la tarjeta. */
    @media (prefers-reduced-motion: no-preference) {
      .stamp {
        animation: stamp 0.4s cubic-bezier(0.2, 0.9, 0.3, 1);
      }
    }
    @keyframes stamp {
      from {
        transform: scale(1.8);
        opacity: 0;
      }
    }
  `,
})
export class StampGrid {
  readonly current = input.required<number>();
  readonly required = input.required<number>();

  /** Si el dueño bajó la meta, el saldo puede superarla hasta el siguiente sello. */
  protected readonly filled = computed(() => Math.min(this.current(), this.required()));
  protected readonly columns = computed(() => {
    const total = this.required();
    if (total <= 5) return total;
    if (total === 6 || total === 9) return 3;
    return total <= 8 || total === 12 ? 4 : 5;
  });
  protected readonly slots = computed(() =>
    Array.from({ length: this.required() }, (_, i) => ({
      number: i + 1,
      stamped: i < this.filled(),
      isPrize: i === this.required() - 1,
      tilt: ((i * 47) % 29) - 14,
    })),
  );
}

import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';

/** Un total con su nombre. */
@Component({
  imports: [DecimalPipe],
  selector: 'app-stat-tile',
  host: { class: 'flex flex-col-reverse justify-end rounded-2xl bg-surface p-4' },
  template: `
    <p class="text-sm text-muted">{{ label() }}</p>
    <p class="text-3xl font-bold">{{ value() | number }}</p>
  `,
})
export class StatTile {
  readonly label = input.required<string>();
  readonly value = input.required<number>();
}

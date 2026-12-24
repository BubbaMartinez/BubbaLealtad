import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import { fillZoom, placeImage } from './place-image';

/** Lado del logo guardado: alcanza para el cartel impreso. */
const SIDE = 480;
const KEY_STEP = 12;
const KEY_MOVES: Record<string, [number, number]> = {
  ArrowLeft: [-KEY_STEP, 0],
  ArrowRight: [KEY_STEP, 0],
  ArrowUp: [0, -KEY_STEP],
  ArrowDown: [0, KEY_STEP],
};

/** Recorte cuadrado del logo: se arrastra y se acerca (RF-15). */
@Component({
  selector: 'app-logo-cropper',
  host: { class: 'grid gap-3 rounded-2xl bg-surface p-5' },
  template: `
    <p id="crop-hint">Arrastra el logo para acomodarlo dentro del cuadro.</p>
    <canvas
      #canvas
      width="480"
      height="480"
      tabindex="0"
      role="img"
      aria-label="Recorte del logo. Muévelo con las flechas."
      class="mx-auto aspect-square w-full max-w-64 cursor-grab touch-none rounded-[20%] border border-muted active:cursor-grabbing"
      (pointerdown)="startDrag($event)"
      (pointermove)="drag($event)"
      (keydown)="moveWithKey($event)"
    ></canvas>
    <label class="grid gap-1 font-semibold">
      Tamaño
      <input
        #range
        type="range"
        class="min-h-11 w-full accent-accent"
        min="1"
        step="0.01"
        [max]="maxZoom()"
        [value]="zoom()"
        (input)="zoom.set(range.valueAsNumber)"
      />
    </label>
    <button type="button" class="btn btn-primary" (click)="cropped.emit(canvas)">
      Usar este recorte
    </button>
    <button type="button" class="btn btn-quiet" (click)="canceled.emit()">Cancelar</button>
  `,
})
export class LogoCropper {
  readonly image = input.required<HTMLImageElement>();
  readonly cropped = output<HTMLCanvasElement>();
  readonly canceled = output<void>();

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly size = computed(() => ({
    width: this.image().naturalWidth,
    height: this.image().naturalHeight,
  }));
  protected readonly maxZoom = computed(() => fillZoom(this.size()) * 3);
  protected readonly zoom = linkedSignal(() => fillZoom(this.size()));
  private readonly shift = linkedSignal({
    source: this.image,
    computation: () => ({ x: 0, y: 0 }),
  });
  private readonly placement = computed(() =>
    placeImage(this.size(), SIDE, this.zoom(), this.shift()),
  );

  /** Se compara con el punto anterior porque no todos los iPhone reportan movementX. */
  private lastPoint?: PointerEvent;

  constructor() {
    afterRenderEffect(() => {
      const { x, y, width, height } = this.placement();
      const context = this.canvas().nativeElement.getContext('2d')!;
      // Blanco para los logos con fondo transparente o que no llenan el cuadro.
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, SIDE, SIDE);
      context.imageSmoothingQuality = 'high';
      context.drawImage(this.image(), x, y, width, height);
    });
  }

  protected startDrag(event: PointerEvent): void {
    if (!event.isPrimary) return;
    this.lastPoint = event;
    this.canvas().nativeElement.setPointerCapture(event.pointerId);
  }

  protected drag(event: PointerEvent): void {
    const last = this.lastPoint;
    // Con dos dedos solo cuenta el primero.
    if (!event.buttons || last?.pointerId !== event.pointerId) return;
    this.lastPoint = event;
    // En pantalla el cuadro es más chico que el dibujo.
    const scale = SIDE / this.canvas().nativeElement.clientWidth;
    this.move((event.clientX - last.clientX) * scale, (event.clientY - last.clientY) * scale);
  }

  protected moveWithKey(event: KeyboardEvent): void {
    const step = KEY_MOVES[event.key];
    if (!step) return;
    event.preventDefault();
    this.move(...step);
  }

  /** Parte de la posición ya limitada, para que al regresar responda de inmediato. */
  private move(dx: number, dy: number): void {
    const { x, y, width, height } = this.placement();
    this.shift.set({ x: x - (SIDE - width) / 2 + dx, y: y - (SIDE - height) / 2 + dy });
  }
}

import { encode } from 'uqr';

export interface PosterContent {
  name: string;
  headline: string;
  url: string;
  color: string;
  contrast: string;
  logo: HTMLImageElement | null;
}

// Proporción A4 vertical: a 150 puntos por pulgada llena la hoja sin verse borroso.
const WIDTH = 1240;
const HEIGHT = 1754;
const MARGIN = 100;
const TEXT_WIDTH = WIDTH - MARGIN * 2;
const HEADER_HEIGHT = 430;
const LOGO_TOP = 40;
const LOGO_SIZE = 220;
const QR_TOP = 710;
const QR_SIZE = 830;

/**
 * Dibuja el cartel de mostrador. La misma imagen se ve en pantalla, se descarga
 * y se imprime, así que lo que se aprueba es lo que sale.
 */
export function drawPoster(content: PosterContent): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = content.color;
  ctx.fillRect(0, 0, WIDTH, HEADER_HEIGHT);

  ctx.fillStyle = content.contrast;
  if (content.logo) {
    drawLogo(ctx, content.logo);
    drawText(ctx, content.name, { center: 340, height: 130, size: 90 });
  } else {
    drawText(ctx, content.name, { center: HEADER_HEIGHT / 2, height: 330, size: 130 });
  }
  ctx.fillStyle = content.color;
  drawText(ctx, content.headline, { center: 595, height: 250, size: 84 });

  drawQr(ctx, content.url);

  ctx.fillStyle = '#17122f';
  drawText(ctx, 'Escanéalo con la cámara de tu celular', { center: 1565, height: 60, size: 46 });
  drawText(ctx, content.url.replace(/^https?:\/\//, ''), { center: 1645, height: 80, size: 38 });
  return canvas;
}

/** Cuadrado con esquinas redondeadas, igual que en la app. */
function drawLogo(ctx: CanvasRenderingContext2D, logo: HTMLImageElement): void {
  const left = (WIDTH - LOGO_SIZE) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(left, LOGO_TOP, LOGO_SIZE, LOGO_SIZE, LOGO_SIZE / 5);
  ctx.clip();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(logo, left, LOGO_TOP, LOGO_SIZE, LOGO_SIZE);
  ctx.restore();
}

/** Negro sobre blanco, sin importar la paleta: es lo que mejor leen las cámaras. */
function drawQr(ctx: CanvasRenderingContext2D, url: string): void {
  // Nivel M: se sigue leyendo aunque se manche o raye alrededor del 15 %.
  const { data, size } = encode(url, { ecc: 'M', border: 4 });
  // Módulos de píxeles enteros, para que los bordes salgan nítidos.
  const module = Math.floor(QR_SIZE / size);
  const left = Math.round((WIDTH - module * size) / 2);
  const top = QR_TOP + Math.round((QR_SIZE - module * size) / 2);
  ctx.fillStyle = '#000000';
  data.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) ctx.fillRect(left + x * module, top + y * module, module, module);
    }),
  );
}

/** Centra el texto y reduce la letra hasta que quepa en el alto disponible. */
function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  box: { center: number; height: number; size: number },
): void {
  let size = box.size;
  let lines: string[];
  do {
    ctx.font = `700 ${size}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;
    lines = wrap(ctx, text);
    size -= 4;
  } while (
    size > 20 &&
    (lines.length * size * 1.2 > box.height ||
      lines.some((line) => ctx.measureText(line).width > TEXT_WIDTH))
  );

  const lineHeight = (size + 4) * 1.15;
  const first = box.center - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, i) => ctx.fillText(line, WIDTH / 2, first + i * lineHeight));
}

function wrap(ctx: CanvasRenderingContext2D, text: string): string[] {
  const lines: string[] = [];
  for (const word of text.trim().split(/\s+/)) {
    const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && ctx.measureText(longer).width <= TEXT_WIDTH) {
      lines[lines.length - 1] = longer;
    } else {
      lines.push(word);
    }
  }
  return lines;
}

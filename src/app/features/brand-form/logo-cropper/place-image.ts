export interface Size {
  width: number;
  height: number;
}

export interface Placement extends Size {
  x: number;
  y: number;
}

/** Acercamiento con el que la imagen llena el cuadro. Con 1 se ve completa. */
export function fillZoom({ width, height }: Size): number {
  return Math.max(width, height) / Math.min(width, height);
}

/**
 * Dónde se dibuja la imagen dentro de un cuadro de lado `side`. El desplazamiento
 * se limita para no dejar huecos en el sentido en que la imagen es más grande.
 */
export function placeImage(
  image: Size,
  side: number,
  zoom: number,
  shift: { x: number; y: number },
): Placement {
  const scale = (side / Math.max(image.width, image.height)) * zoom;
  const width = image.width * scale;
  const height = image.height * scale;
  return {
    width,
    height,
    x: (side - width) / 2 + clamp(shift.x, (width - side) / 2),
    y: (side - height) / 2 + clamp(shift.y, (height - side) / 2),
  };
}

function clamp(value: number, limit: number): number {
  const max = Math.max(0, limit);
  return Math.min(max, Math.max(-max, value));
}

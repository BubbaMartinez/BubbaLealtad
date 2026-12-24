/** Lo que acepta el bucket business-assets: solo WebP de hasta 150 KB. */
const MAX_BYTES = 150 * 1024;
const MAX_SIDE = 1080;
const QUALITIES = [80, 65, 50, 35];

/**
 * Reduce una foto a WebP de hasta 150 KB en el propio teléfono (RF-07).
 * Usa un codificador WebAssembly porque Safari no sabe crear WebP desde un canvas.
 */
export async function compressImage(file: Blob): Promise<Blob> {
  const { default: encode, init } = await import('@jsquash/webp/encode');
  await init({ locateFile: (name: string) => `/assets/webp/${name}` });

  const image = await loadImage(file);
  let side = Math.min(MAX_SIDE, Math.max(image.naturalWidth, image.naturalHeight));
  for (; side >= 200; side = Math.round(side * 0.75)) {
    const pixels = draw(image, side);
    for (const quality of QUALITIES) {
      const bytes = await encode(pixels, { quality });
      if (bytes.byteLength <= MAX_BYTES) return new Blob([bytes], { type: 'image/webp' });
    }
  }
  throw new Error('La imagen no se pudo reducir a 150 KB');
}

async function loadImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    // Un <img> ya aplica la rotación con la que se tomó la foto.
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function draw(image: HTMLImageElement, longestSide: number): ImageData {
  const scale = longestSide / Math.max(image.naturalWidth, image.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d')!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

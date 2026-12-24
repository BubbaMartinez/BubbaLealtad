import { fillZoom, placeImage } from './place-image';

const wide = { width: 400, height: 200 };

describe('placeImage', () => {
  it('con zoom 1 se ve completa y centrada', () => {
    expect(placeImage(wide, 100, 1, { x: 0, y: 0 })).toEqual({
      width: 100,
      height: 50,
      x: 0,
      y: 25,
    });
  });

  it('al llenar el cuadro, arrastrar de más no deja huecos', () => {
    const placed = placeImage(wide, 100, fillZoom(wide), { x: 999, y: 999 });
    expect(placed).toEqual({ width: 200, height: 100, x: 0, y: 0 });
  });
});

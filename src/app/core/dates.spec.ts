import { endOfDay, toDateInput } from './dates';

describe('fechas de vencimiento', () => {
  it('vence al terminar el día elegido y se vuelve a leer igual', () => {
    const end = endOfDay('2027-01-05')!;
    expect(end.getDate()).toBe(5);
    expect(end.getHours()).toBe(23);
    expect(toDateInput(end)).toBe('2027-01-05');
  });

  it('sin fecha no vence', () => {
    expect(endOfDay('')).toBeNull();
  });
});

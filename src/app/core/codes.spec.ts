import { formatCode, parseCode, qrText, readQr } from './codes';

describe('códigos', () => {
  it('distingue el QR de un cliente del de un premio', () => {
    expect(readQr(qrText('customer', 'ABCD2345'))).toEqual({ kind: 'customer', code: 'ABCD2345' });
    expect(readQr(qrText('reward', 'ABCD2345'))).toEqual({ kind: 'reward', code: 'ABCD2345' });
  });

  it('rechaza los QR que no son de la app', () => {
    expect(readQr('https://lealtad.example/mi-cafe')).toBeNull();
    expect(readQr('ABCD2345')).toBeNull();
    expect(readQr('PREMIO ABC')).toBeNull();
  });

  it('acepta el código como lo dicta o teclea una persona', () => {
    expect(formatCode('ABCD2345')).toBe('ABCD-2345');
    expect(parseCode(' abcd-2345 ')).toBe('ABCD2345');
    expect(parseCode('abcd 2345')).toBe('ABCD2345');
  });

  it('un nombre de ocho letras con I u O no es un código', () => {
    expect(parseCode('Fernando')).toBeNull();
    expect(parseCode('ABC')).toBeNull();
  });
});

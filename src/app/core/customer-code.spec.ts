import {
  customerQrText,
  formatCustomerCode,
  parseCustomerCode,
  readCustomerQr,
} from './customer-code';

describe('código de cliente', () => {
  it('lee el QR que la propia app genera', () => {
    expect(readCustomerQr(customerQrText('ABCD2345'))).toBe('ABCD2345');
  });

  it('no confunde otros QR con el de un cliente', () => {
    expect(readCustomerQr('https://lealtad.example/mi-cafe')).toBeNull();
    expect(readCustomerQr('PREMIO ABCD2345')).toBeNull();
    expect(readCustomerQr('ABCD2345')).toBeNull();
  });

  it('acepta el código como lo dicta o teclea una persona', () => {
    expect(formatCustomerCode('ABCD2345')).toBe('ABCD-2345');
    expect(parseCustomerCode(' abcd-2345 ')).toBe('ABCD2345');
    expect(parseCustomerCode('abcd 2345')).toBe('ABCD2345');
  });

  it('un nombre de ocho letras con I u O no es un código', () => {
    expect(parseCustomerCode('Fernando')).toBeNull();
    expect(parseCustomerCode('ABC')).toBeNull();
  });
});

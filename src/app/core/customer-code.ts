// El QR del cliente dice "CLIENTE ABCD2345". El prefijo permite distinguirlo del
// QR del mostrador, que es una liga, y del cupón de premio.
const PREFIX = 'CLIENTE ';
const CODE = /^[A-HJ-NP-Z2-9]{8}$/;

/** Contenido del QR personal. */
export function customerQrText(code: string): string {
  return PREFIX + code;
}

/** Código que trae un QR escaneado, o null si no es el QR de un cliente. */
export function readCustomerQr(text: string): string | null {
  return text.startsWith(PREFIX) ? parseCustomerCode(text.slice(PREFIX.length)) : null;
}

/** Acepta el código tecleado con guion, espacios o minúsculas. */
export function parseCustomerCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]/g, '');
  return CODE.test(code) ? code : null;
}

/** ABCD-2345: en dos partes es más fácil de dictar. */
export function formatCustomerCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

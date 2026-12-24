export type CodeKind = 'customer' | 'reward';

// El QR dice "CLIENTE ABCD2345" o "PREMIO ABCD2345". El prefijo permite que el
// mostrador use un solo lector y los distinga del QR del mostrador, que es una liga.
const PREFIXES: Record<CodeKind, string> = { customer: 'CLIENTE ', reward: 'PREMIO ' };
const CODE = /^[A-HJ-NP-Z2-9]{8}$/;

export function qrText(kind: CodeKind, code: string): string {
  return PREFIXES[kind] + code;
}

/** Qué trae un QR escaneado, o null si no es de esta app. */
export function readQr(text: string): { kind: CodeKind; code: string } | null {
  for (const kind of ['customer', 'reward'] as const) {
    if (!text.startsWith(PREFIXES[kind])) continue;
    const code = parseCode(text.slice(PREFIXES[kind].length));
    return code ? { kind, code } : null;
  }
  return null;
}

/** Acepta el código tecleado con guion, espacios o minúsculas. */
export function parseCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]/g, '');
  return CODE.test(code) ? code : null;
}

/** ABCD-2345: en dos partes es más fácil de dictar. */
export function formatCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

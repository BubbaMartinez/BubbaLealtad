/** Traduce los errores al guardar la marca. */
export function brandErrorMessage(error: { code?: string; statusCode?: string }): string {
  // no_rows y 42501: la seguridad de la base de datos no permitió el cambio.
  if (error.code === 'no_rows' || error.code === '42501' || error.statusCode === '403') {
    return 'No se guardó. Tu negocio está suspendido o tu cuenta ya no es la del dueño.';
  }
  // 23514: un dato no cumple las reglas de la tabla.
  if (error.code === '23514') return 'No se guardó. Revisa los datos e intenta otra vez.';
  if (error.code || error.statusCode) return 'No se guardó por un error. Intenta otra vez.';
  return 'No pudimos confirmar el cambio. Revisa tu conexión e intenta otra vez.';
}

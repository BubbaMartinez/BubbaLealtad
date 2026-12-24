/** Traduce los errores al publicar, cambiar o eliminar una promoción. */
export function promoErrorMessage(error: { code?: string; statusCode?: string }): string {
  // no_rows y 42501: la seguridad de la base de datos no permitió el cambio.
  if (error.code === 'no_rows' || error.code === '42501' || error.statusCode === '403') {
    return 'No se guardó el cambio. La publicación ya no existe, o tu negocio está suspendido. Vuelve a abrir la lista.';
  }
  if (error.code || error.statusCode) return 'No se guardó por un error. Intenta otra vez.';
  return 'No pudimos confirmar el cambio. Revisa tu conexión e intenta otra vez.';
}

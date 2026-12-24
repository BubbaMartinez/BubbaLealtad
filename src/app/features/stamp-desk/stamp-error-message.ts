/** Traduce los errores de grant_stamps() y search_customers() para el mostrador. */
export function stampErrorMessage(error: { code?: string; message?: string }): string {
  const message = error.message ?? '';
  if (message.includes('customer_not_found')) {
    return 'Ese código no es de ningún cliente. Revísalo o escanea su QR.';
  }
  if (message.includes('business_suspended')) {
    return 'Este negocio está suspendido y no puede dar sellos. Los datos se conservan.';
  }
  if (message.includes('not_business_operator')) {
    return 'Tu cuenta ya no puede dar sellos en este negocio.';
  }
  if (error.code) return 'No se dieron los sellos por un error. Intenta otra vez.';
  // Sin código no hubo respuesta: la base de datos pudo alcanzar a guardarlos.
  return 'Se perdió la conexión y no sabemos si los sellos se dieron. Antes de repetir, cancela y vuelve a buscar al cliente para ver cuántos lleva.';
}

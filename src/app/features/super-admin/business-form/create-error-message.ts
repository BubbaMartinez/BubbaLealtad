/** Traduce el error de create_business() a un texto para el super admin. */
export function createErrorMessage(error: { code?: string; message?: string }): string {
  const message = error.message ?? '';
  if (error.code === '23505') return 'Esa liga ya la usa otro negocio. Prueba con otra.';
  if (message.includes('businesses_slug_reserved')) {
    return 'Esa liga está reservada para la app. Prueba con otra.';
  }
  if (message.includes('businesses_slug_format')) {
    return 'La liga debe tener de 3 a 40 letras sin acento, números o guiones.';
  }
  if (message.includes('invalid_owner_email')) {
    return 'Revisa el correo del dueño: parece incompleto.';
  }
  if (message.includes('not_super_admin')) return 'Tu cuenta no puede dar de alta negocios.';
  // PGRST202: la función no existe todavía en este proyecto de Supabase.
  if (error.code === 'PGRST202') {
    return 'Falta ejecutar en Supabase el SQL del alta de negocios (migración 005).';
  }
  return 'No pudimos crear el negocio. Revisa tu conexión e intenta otra vez.';
}

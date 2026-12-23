const MESSAGES: Record<string, string> = {
  otp_expired: 'El enlace o código no es válido o ya venció. Pide uno nuevo.',
  over_email_send_rate_limit: 'Ya enviamos varios correos. Espera unos minutos y pide otro.',
  over_request_rate_limit: 'Hubo demasiados intentos. Espera unos minutos y vuelve a intentar.',
  email_address_invalid: 'Ese correo no es válido. Revísalo y vuelve a intentar.',
  email_address_not_authorized: 'Todavía no podemos enviar correos a esa dirección.',
  access_denied: 'No se completó la entrada. Vuelve a intentar.',
};

/** Traduce el código de error de Supabase Auth a un texto para la persona. */
export function authErrorMessage(code: unknown): string {
  return (
    MESSAGES[String(code)] ??
    'No pudimos completar la operación. Revisa tu conexión e intenta otra vez.'
  );
}

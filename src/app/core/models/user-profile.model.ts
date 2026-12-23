export type GlobalRole = 'user' | 'super_admin';

/** Perfil propio de quien tiene la sesión abierta. */
export interface UserProfile {
  id: string;
  name: string;
  globalRole: GlobalRole;
  emailOrPhone: string | null;
  customerQrCode: string;
}

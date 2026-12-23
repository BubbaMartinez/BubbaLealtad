import { inject, Injectable, resource, signal } from '@angular/core';
import { GlobalRole, UserProfile } from '../models/user-profile.model';
import { SupabaseService } from './supabase.service';

interface UserRow {
  id: string;
  name: string;
  global_role: GlobalRole;
  email_or_phone: string | null;
  customer_qr_code: string;
}

/** Sesión y perfil de la persona. Todos los métodos lanzan el error de Supabase. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SupabaseService);
  private readonly currentUserId = signal<string | null | undefined>(undefined);

  /** undefined: aún no se sabe; null: sin sesión. */
  readonly userId = this.currentUserId.asReadonly();

  /** Se carga solo al abrir sesión y se vacía al cerrarla. */
  readonly profile = resource({
    params: () => this.currentUserId() ?? undefined,
    loader: ({ params: id }) => this.loadProfile(id),
  });

  constructor() {
    if (!this.supabase.isConfigured) {
      this.currentUserId.set(null);
      return;
    }
    // También recoge la sesión que viene en la liga del correo o de Google.
    // Aquí no se debe llamar a Supabase: bloquearía al propio cliente de Auth.
    this.supabase.client.auth.onAuthStateChange((_event, session) =>
      this.currentUserId.set(session?.user.id ?? null),
    );
  }

  /** Envía un correo para entrar. Si la persona no tiene cuenta, la crea. */
  async sendEmail(email: string, returnUrl: string): Promise<void> {
    const { error } = await this.supabase.client.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: loginUrl(returnUrl) },
    });
    if (error) throw error;
  }

  async verifyCode(email: string, code: string): Promise<void> {
    const { error } = await this.supabase.client.auth.verifyOtp({
      email,
      token: code,
      type: 'email',
    });
    if (error) throw error;
  }

  /** Sale de la app hacia Google; la persona regresa a /login. */
  async signInWithGoogle(returnUrl: string): Promise<void> {
    const { error } = await this.supabase.client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: loginUrl(returnUrl) },
    });
    if (error) throw error;
  }

  async saveName(name: string): Promise<void> {
    const { error } = await this.supabase.client
      .from('users')
      .update({ name })
      .eq('id', this.currentUserId());
    if (error) throw error;
    this.profile.update((profile) => profile && { ...profile, name });
  }

  /** Cierra la sesión solo en este dispositivo. */
  async signOut(): Promise<void> {
    const { error } = await this.supabase.client.auth.signOut({ scope: 'local' });
    if (error) throw error;
  }

  private async loadProfile(id: string): Promise<UserProfile> {
    const { data, error } = await this.supabase.client
      .from('users')
      .select('id, name, global_role, email_or_phone, customer_qr_code')
      .eq('id', id)
      .single<UserRow>();
    if (error) throw error;
    return {
      id: data.id,
      name: data.name,
      globalRole: data.global_role,
      emailOrPhone: data.email_or_phone,
      customerQrCode: data.customer_qr_code,
    };
  }
}

function loginUrl(returnUrl: string): string {
  return `${location.origin}/login?returnUrl=${encodeURIComponent(returnUrl)}`;
}

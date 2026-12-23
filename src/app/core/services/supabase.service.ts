import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

/** Único punto donde se crea el cliente de Supabase. */
@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly isConfigured = Boolean(environment.supabaseUrl && environment.supabaseAnonKey);

  private instance?: SupabaseClient;

  get client(): SupabaseClient {
    if (!this.isConfigured) {
      throw new Error('Falta la URL o la llave pública de Supabase en src/environments.');
    }
    return (this.instance ??= createClient(environment.supabaseUrl, environment.supabaseAnonKey));
  }
}

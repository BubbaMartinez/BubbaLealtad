import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { Business } from '../models/business.model';
import { SupabaseService } from '../services/supabase.service';
import { TenantService } from '../services/tenant.service';
import { ThemeService } from '../services/theme.service';

/** Carga el negocio de /:slug y aplica su marca antes de mostrar la página. */
export const businessSlugResolver: ResolveFn<Business> = async (route) => {
  const router = inject(Router);
  const tenant = inject(TenantService);
  const theme = inject(ThemeService);
  // skipLocationChange conserva la liga original para poder reintentar.
  const redirect = (url: string) =>
    new RedirectCommand(router.parseUrl(url), { skipLocationChange: true });

  if (!inject(SupabaseService).isConfigured) return redirect('/');

  try {
    const business = await tenant.loadBySlug(route.paramMap.get('slug')!);
    if (!business) return redirect('/negocio/no-encontrado');
    theme.apply(business);
    return business;
  } catch (error) {
    console.error('No se pudo cargar el negocio', error);
    return redirect('/negocio/sin-conexion');
  }
};

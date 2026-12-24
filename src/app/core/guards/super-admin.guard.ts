import { computed, inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { filter, take } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Espera a conocer la sesión y el perfil, y solo deja pasar al super admin.
 * Es comodidad para la persona: quien protege los datos es la base de datos.
 */
export const superAdminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const decision = computed(() => {
    const userId = auth.userId();
    if (userId === undefined) return undefined;
    if (userId === null) {
      return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    }
    if (auth.profile.error()) return stay(router, '/negocio/sin-conexion');
    if (!auth.profile.hasValue()) return undefined;
    return (
      auth.profile.value().globalRole === 'super_admin' || stay(router, '/negocio/sin-permiso')
    );
  });

  return toObservable(decision).pipe(
    filter((value) => value !== undefined),
    take(1),
  );
};

/** Muestra un aviso sin cambiar la liga, para poder reintentar. */
function stay(router: Router, url: string): RedirectCommand {
  return new RedirectCommand(router.parseUrl(url), { skipLocationChange: true });
}

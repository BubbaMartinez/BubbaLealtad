import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { BusinessRole } from '../models/loyalty.model';
import { AuthService } from '../services/auth.service';
import { LoyaltyService } from '../services/loyalty.service';

// Estos guards son comodidad para la persona: quien protege los datos es la base de datos.

/** Pide entrar a quien no tiene sesión y luego la regresa a la misma página. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  return (await knownUserId()) ? true : loginTree(router, state.url);
};

/** La portada es para visitantes: quien ya entró va directo a sus tarjetas. */
export const visitorGuard: CanActivateFn = async () => {
  const router = inject(Router);
  return (await knownUserId()) ? router.createUrlTree(['/wallet']) : true;
};

/** Dar sellos y canjear premios: el dueño o un cajero del negocio de /:slug. */
export const operatorGuard = roleGuard(['owner', 'staff']);

/** Ver el resumen, publicar promociones y editar la marca: solo el dueño del negocio de /:slug. */
export const ownerGuard = roleGuard(['owner']);

function roleGuard(roles: BusinessRole[]): CanActivateFn {
  return async (route, state) => {
    const router = inject(Router);
    const loyalty = inject(LoyaltyService);
    const userId = await knownUserId();
    if (!userId) return loginTree(router, state.url);
    // skipLocationChange conserva la liga para poder reintentar.
    const stay = (url: string) =>
      new RedirectCommand(router.parseUrl(url), { skipLocationChange: true });
    try {
      const allowed = await loyalty.hasRole(route.paramMap.get('slug')!, userId, roles);
      return allowed || stay('/negocio/sin-acceso');
    } catch (error) {
      console.error('No se pudo revisar el permiso', error);
      return stay('/negocio/sin-conexion');
    }
  };
}

/** Espera a saber si hay sesión. Llamar antes del primer await del guard. */
function knownUserId(): Promise<string | null> {
  return firstValueFrom(
    toObservable(inject(AuthService).userId).pipe(filter((id) => id !== undefined)),
  );
}

function loginTree(router: Router, returnUrl: string) {
  return router.createUrlTree(['/login'], { queryParams: { returnUrl } });
}

import { Routes } from '@angular/router';
import { authGuard, operatorGuard, ownerGuard, visitorGuard } from './core/guards/session.guard';
import { superAdminGuard } from './core/guards/super-admin.guard';
import { businessSlugResolver } from './core/resolvers/business-slug.resolver';
import { Home } from './features/home/home';
import { StatusPage } from './shared/components/status-page';

// El orden importa: /:slug acepta cualquier palabra, así que las rutas fijas van antes.
// Cada ruta fija nueva de un solo segmento debe agregarse también a
// businesses_slug_reserved en la base de datos.
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [visitorGuard],
    component: Home,
    title: 'Lealtad',
  },
  {
    path: 'login',
    title: 'Entrar',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'wallet',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        title: 'Mis tarjetas',
        loadComponent: () => import('./features/wallet/wallet').then((m) => m.Wallet),
      },
      {
        path: 'qr',
        title: 'Mi QR',
        loadComponent: () => import('./features/customer-qr/customer-qr').then((m) => m.CustomerQr),
      },
    ],
  },
  {
    path: 'super-admin',
    canActivate: [superAdminGuard],
    children: [
      {
        path: '',
        title: 'Negocios',
        loadComponent: () =>
          import('./features/super-admin/business-list/business-list').then((m) => m.BusinessList),
      },
      {
        path: 'nuevo',
        title: 'Alta de negocio',
        loadComponent: () =>
          import('./features/super-admin/business-form/business-form').then((m) => m.BusinessForm),
      },
      {
        path: 'resumen',
        title: 'Resumen de la plataforma',
        loadComponent: () =>
          import('./features/super-admin/platform-summary/platform-summary').then(
            (m) => m.PlatformSummary,
          ),
      },
      {
        path: 'negocio/:id',
        title: 'Plan del negocio',
        loadComponent: () =>
          import('./features/super-admin/business-plan/business-plan').then((m) => m.BusinessPlan),
      },
    ],
  },
  {
    path: 'negocio/no-encontrado',
    component: StatusPage,
    title: 'Negocio no encontrado',
    data: {
      heading: 'No encontramos este negocio',
      message: 'Revisa que la liga esté completa o vuelve a escanear el QR del mostrador.',
    },
  },
  {
    path: 'negocio/sin-conexion',
    component: StatusPage,
    title: 'Sin conexión',
    data: {
      heading: 'No pudimos cargar esta página',
      message: 'Revisa tu conexión a internet y vuelve a abrir la liga.',
    },
  },
  {
    path: 'negocio/sin-permiso',
    component: StatusPage,
    title: 'Sin permiso',
    data: {
      heading: 'Tu cuenta no puede abrir esta página',
      message: 'Es solo para quien administra la plataforma. Revisa con qué correo entraste.',
    },
  },
  {
    path: 'negocio/sin-acceso',
    component: StatusPage,
    title: 'Sin permiso',
    data: {
      heading: 'Tu cuenta no tiene permiso en este negocio',
      message:
        'Los sellos y premios son para el dueño y sus cajeros; el resumen, las promociones y la marca, solo para el dueño. Revisa con qué correo entraste.',
    },
  },
  {
    path: ':slug',
    resolve: { business: businessSlugResolver },
    loadComponent: () => import('./features/storefront/storefront').then((m) => m.Storefront),
  },
  {
    path: ':slug/qr',
    resolve: { business: businessSlugResolver },
    loadComponent: () => import('./features/qr-poster/qr-poster').then((m) => m.QrPoster),
  },
  {
    path: ':slug/admin',
    canActivate: [operatorGuard],
    resolve: { business: businessSlugResolver },
    loadComponent: () => import('./features/stamp-desk/stamp-desk').then((m) => m.StampDesk),
  },
  {
    path: ':slug/admin/resumen',
    canActivate: [ownerGuard],
    resolve: { business: businessSlugResolver },
    loadComponent: () =>
      import('./features/business-summary/business-summary').then((m) => m.BusinessSummaryPage),
  },
  {
    path: ':slug/admin/marca',
    canActivate: [ownerGuard],
    resolve: { business: businessSlugResolver },
    loadComponent: () => import('./features/brand-form/brand-form').then((m) => m.BrandForm),
  },
  {
    path: ':slug/promos',
    resolve: { business: businessSlugResolver },
    loadComponent: () => import('./features/promo-board/promo-board').then((m) => m.PromoBoard),
  },
  {
    path: ':slug/admin/promos',
    canActivate: [ownerGuard],
    resolve: { business: businessSlugResolver },
    loadComponent: () =>
      import('./features/promo-manager/promo-manager').then((m) => m.PromoManager),
  },
  {
    path: ':slug/admin/promos/nueva',
    canActivate: [ownerGuard],
    resolve: { business: businessSlugResolver },
    loadComponent: () =>
      import('./features/promo-manager/promo-form/promo-form').then((m) => m.PromoForm),
  },
  {
    path: ':slug/admin/promos/:id',
    canActivate: [ownerGuard],
    resolve: { business: businessSlugResolver },
    loadComponent: () =>
      import('./features/promo-manager/promo-form/promo-form').then((m) => m.PromoForm),
  },
  {
    path: '**',
    component: StatusPage,
    title: 'Página no encontrada',
    data: {
      heading: 'Esta página no existe',
      message: 'Revisa la liga que abriste.',
    },
  },
];

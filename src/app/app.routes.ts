import { Routes } from '@angular/router';
import { superAdminGuard } from './core/guards/super-admin.guard';
import { businessSlugResolver } from './core/resolvers/business-slug.resolver';
import { Home } from './features/home/home';
import { StatusPage } from './shared/components/status-page';

// El orden importa: /:slug acepta cualquier palabra, así que las rutas fijas van antes.
// Cada ruta fija nueva de un solo segmento debe agregarse también a
// businesses_slug_reserved en la base de datos.
export const routes: Routes = [
  { path: '', pathMatch: 'full', component: Home, title: 'Lealtad' },
  {
    path: 'login',
    title: 'Entrar',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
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
    path: '**',
    component: StatusPage,
    title: 'Página no encontrada',
    data: {
      heading: 'Esta página no existe',
      message: 'Revisa la liga que abriste.',
    },
  },
];

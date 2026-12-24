import { Plan, PlanStatus } from './models/business.model';

export const PLAN_NAMES: Record<PlanStatus, string> = {
  trial: 'En prueba',
  active: 'Activo',
  suspended: 'Suspendido',
};

/** Con cuántos días de anticipación un negocio aparece en "Por vencer". */
const DUE_SOON_DAYS = 7;

/** "Vence en 3 días", "Venció ayer". La fecha solo avisa: al vencer nada se bloquea solo. */
export function dueText(expiresAt: Date | null): string {
  if (!expiresAt) return 'Sin fecha de vencimiento';
  const days = daysUntil(expiresAt);
  if (days === 0) return expiresAt <= new Date() ? 'Venció hoy' : 'Vence hoy';
  if (days === 1) return 'Vence mañana';
  if (days === -1) return 'Venció ayer';
  return days > 0 ? `Vence en ${days} días` : `Venció hace ${-days} días`;
}

/** Vence en los próximos días o ya venció, y sigue operando. */
export function isDue(plan: Plan): boolean {
  return (
    plan.planStatus !== 'suspended' &&
    plan.planExpiresAt !== null &&
    daysUntil(plan.planExpiresAt) <= DUE_SOON_DAYS
  );
}

/** Días de calendario, en la hora local. Redondea por los cambios de horario. */
function daysUntil(date: Date): number {
  const today = new Date().setHours(0, 0, 0, 0);
  return Math.round((new Date(date).setHours(0, 0, 0, 0) - today) / (24 * 60 * 60 * 1000));
}

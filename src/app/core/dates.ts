/** "5 de enero", o "5 de enero de 2027" si no es de este año. */
export function formatDay(date: Date): string {
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/** Valor para un <input type="date">, en la hora local. */
export function toDateInput(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Último instante de ese día en la hora local, o null si el campo está vacío. */
export function endOfDay(dateInput: string): Date | null {
  return dateInput ? new Date(`${dateInput}T23:59:59.999`) : null;
}

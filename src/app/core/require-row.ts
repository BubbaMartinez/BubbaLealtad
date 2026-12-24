/**
 * Sin permiso, la base de datos no da error: simplemente no cambia ninguna fila.
 * Se revisa lo que devolvió .select() para no decir que se guardó.
 */
export function requireRow(rows: unknown[]): void {
  if (!rows.length) throw { code: 'no_rows', message: 'row_not_changed' };
}

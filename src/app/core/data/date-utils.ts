/** Fecha yyyy-MM-dd a ISO sin hora (medianoche UTC, igual a como la muestra FormatService.date). */
export function toIsoDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toISOString();
}

/** Fecha de hoy en hora local, yyyy-MM-dd. */
export function localToday(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Día siguiente de una fecha yyyy-MM-dd (o ISO), yyyy-MM-dd. */
export function nextDay(date: string): string {
  const day = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

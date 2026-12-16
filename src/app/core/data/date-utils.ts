/** Fecha yyyy-MM-dd a ISO sin hora (medianoche UTC, igual a como la muestra FormatService.date). */
export function toIsoDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toISOString();
}

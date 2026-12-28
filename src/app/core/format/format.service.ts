import { Injectable, computed, inject } from '@angular/core';
import { TenantService } from '@core/tenant/tenant.service';

@Injectable({ providedIn: 'root' })
export class FormatService {
  private readonly tenants = inject(TenantService);

  private readonly decimalFmt = computed(
    () =>
      new Intl.NumberFormat(this.tenants.locale(), {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
  );
  private readonly dateFmt = computed(
    () => new Intl.DateTimeFormat(this.tenants.locale(), { dateStyle: 'medium', timeZone: 'UTC' }),
  );

  /** Monto con el código de moneda indicado y dos decimales (ej. PEN 18,500.00). */
  amount(value: number | null | undefined, currencyCode: string): string {
    return value == null ? '' : `${currencyCode} ${this.decimalFmt().format(value)}`.trim();
  }

  /** Tamaño de archivo legible (ej. 820 KB, 1.2 MB). */
  fileSize(bytes: number): string {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private readonly dateTimeFmt = computed(
    () =>
      new Intl.DateTimeFormat(this.tenants.locale(), {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
  );

  /** Fecha y hora cortas en hora local (dd/mm/aa hh:mm en es-PE). */
  dateTime(value: Date | string | null | undefined): string {
    if (value == null || value === '') return '';
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime())
      ? String(value)
      : this.dateTimeFmt().format(date).replace(',', '');
  }

  /** Formatea una fecha con el formato regional de la empresa activa. */
  date(value: Date | string | null | undefined): string {
    if (value == null || value === '') return '';
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : this.dateFmt().format(date);
  }
}

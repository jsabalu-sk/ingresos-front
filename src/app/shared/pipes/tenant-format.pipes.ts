import { Pipe, PipeTransform, inject } from '@angular/core';
import { FormatService } from '@core/format/format.service';

@Pipe({ name: 'appCurrency', pure: false })
export class AppCurrencyPipe implements PipeTransform {
  private readonly format = inject(FormatService);
  transform(value: number | null | undefined): string {
    return this.format.currency(value);
  }
}

@Pipe({ name: 'appDate', pure: false })
export class AppDatePipe implements PipeTransform {
  private readonly format = inject(FormatService);
  transform(value: Date | string | null | undefined): string {
    return this.format.date(value);
  }
}

@Pipe({ name: 'appNumber', pure: false })
export class AppNumberPipe implements PipeTransform {
  private readonly format = inject(FormatService);
  transform(value: number | null | undefined): string {
    return this.format.number(value);
  }
}

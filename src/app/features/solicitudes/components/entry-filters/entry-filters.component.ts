import { ChangeDetectionStrategy, Component, effect, inject, input, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ButtonComponent, FormFieldComponent } from '@shared/ui';
import { EntryFilters } from '../../data/entry-list-params';

/** Filtros de una lista de solicitudes: Nº de pedido y documento del proveedor. */
@Component({
  selector: 'app-entry-filters',
  imports: [ReactiveFormsModule, ButtonComponent, FormFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './entry-filters.component.html',
})
export class EntryFiltersComponent {
  readonly orderNumber = input('');
  readonly providerDocument = input('');
  readonly applied = output<EntryFilters>();
  readonly cleared = output<void>();

  protected readonly filters = inject(NonNullableFormBuilder).group({
    pedido: [''],
    documento: [''],
  });

  constructor() {
    // El formulario refleja los filtros aplicados (los de la URL).
    effect(() =>
      this.filters.setValue({ pedido: this.orderNumber(), documento: this.providerDocument() }),
    );
  }

  protected apply(): void {
    const { pedido, documento } = this.filters.getRawValue();
    this.applied.emit({ orderNumber: pedido, providerDocument: documento });
  }

  /** Vacía también lo escrito sin aplicar. */
  protected clear(): void {
    this.filters.reset();
    this.cleared.emit();
  }

  /** Deja solo dígitos en el documento del proveedor. */
  protected onlyDigits(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '');
    if (digits !== input.value) this.filters.controls.documento.setValue(digits);
  }
}

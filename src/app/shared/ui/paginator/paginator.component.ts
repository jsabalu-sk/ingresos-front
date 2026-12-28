import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ButtonComponent } from '../button/button.component';
import { SelectComponent, toSelectOptions } from '../select/select.component';

@Component({
  selector: 'app-paginator',
  imports: [ButtonComponent, SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'flex flex-wrap items-center justify-between gap-4 px-4 py-3 text-[13px] text-ink-muted',
  },
  templateUrl: './paginator.component.html',
})
export class PaginatorComponent {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();
  /** Opciones de "N por página"; si está vacío no se muestra el selector. */
  readonly pageSizeOptions = input<readonly number[]>([]);
  /** Nombre de lo que se cuenta: "1–5 de 24 solicitudes". */
  readonly itemLabel = input('');
  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  protected readonly sizeOptions = computed(() =>
    toSelectOptions(
      this.pageSizeOptions(),
      (size) => size,
      (size) => `${size} por página`,
    ),
  );
  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.pageSize())),
  );
  protected readonly from = computed(() =>
    this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1,
  );
  protected readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.total()));

  protected go(page: number): void {
    if (page >= 1 && page <= this.totalPages() && page !== this.page()) this.pageChange.emit(page);
  }

  protected changeSize(value: string): void {
    const size = Number(value);
    if (size > 0 && size !== this.pageSize()) this.pageSizeChange.emit(size);
  }
}

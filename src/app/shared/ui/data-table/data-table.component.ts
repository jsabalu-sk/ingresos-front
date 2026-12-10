import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  contentChild,
  contentChildren,
  inject,
  input,
} from '@angular/core';
import { FormatService } from '@core/format/format.service';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { SpinnerComponent } from '../spinner/spinner.component';
import { CellContext, CellTemplateDirective } from './cell-template.directive';
import { ColumnAlign, TableColumn } from './table-column.model';

@Component({
  selector: 'app-data-table',
  imports: [NgTemplateOutlet, SpinnerComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block overflow-x-auto' },
  templateUrl: './data-table.component.html',
})
export class DataTableComponent<T extends object> {
  private readonly format = inject(FormatService);

  readonly columns = input.required<readonly TableColumn<T>[]>();
  readonly data = input<readonly T[]>([]);
  readonly loading = input(false);
  readonly emptyMessage = input('No hay registros para mostrar.');
  readonly trackBy = input<keyof T | null>(null);

  protected readonly actionsTpl = contentChild<TemplateRef<CellContext<T>>>('actions');
  private readonly cellTemplates = contentChildren(CellTemplateDirective);

  protected readonly cellTemplateMap = computed(
    () =>
      new Map(
        this.cellTemplates().map((d) => [d.column(), d.template as TemplateRef<CellContext<T>>]),
      ),
  );
  protected readonly colspan = computed(() => this.columns().length + (this.actionsTpl() ? 1 : 0));

  protected rowId(row: T, index: number): unknown {
    const key = this.trackBy();
    return key ? row[key] : index;
  }

  protected align(col: TableColumn<T>): ColumnAlign {
    return col.align ?? (col.type === 'number' || col.type === 'currency' ? 'right' : 'left');
  }

  protected cellValue(row: T, col: TableColumn<T>): string {
    if (col.format) return col.format(row);
    const value: unknown = row[col.key];
    switch (col.type) {
      case 'currency':
        return this.format.currency(value as number);
      case 'number':
        return this.format.number(value as number);
      case 'date':
        return this.format.date(value as string | Date);
      default:
        return value == null ? '' : String(value);
    }
  }
}

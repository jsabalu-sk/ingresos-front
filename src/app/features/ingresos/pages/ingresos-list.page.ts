import { MODAL_TEXTS } from '@core/config/modal-texts';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { PageQuery } from '@core/models';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  BadgeComponent,
  ButtonComponent,
  CardComponent,
  CellTemplateDirective,
  DataTableComponent,
  ModalComponent,
  PageHeaderComponent,
  PaginatorComponent,
  TableColumn,
} from '@shared/ui';
import { IngresosRepository } from '../data/ingresos.repository';
import { INGRESO_ESTADO_VIEW, Ingreso } from '../models/ingreso.model';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-ingresos-list-page',
  imports: [
    PageHeaderComponent,
    CardComponent,
    DataTableComponent,
    CellTemplateDirective,
    PaginatorComponent,
    ButtonComponent,
    BadgeComponent,
    ModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ingresos-list.page.html',
})
export class IngresosListPage {
  private readonly repository = inject(IngresosRepository);

  protected readonly modals = MODAL_TEXTS;
  protected readonly showModal = signal(false);
  protected readonly page = signal(1);
  protected readonly pageSize = PAGE_SIZE;

  protected readonly ingresos = tenantResource({
    params: (): PageQuery => ({ page: this.page(), pageSize: this.pageSize }),
    stream: (query) => this.repository.list(query),
  });

  protected readonly columns: readonly TableColumn<Ingreso>[] = [
    { key: 'fecha', header: 'Fecha', type: 'date' },
    { key: 'concepto', header: 'Concepto' },
    { key: 'monto', header: 'Monto', type: 'currency' },
    { key: 'estado', header: 'Estado' },
  ];

  protected estadoOf(row: Ingreso) {
    return INGRESO_ESTADO_VIEW[row.estado];
  }

  protected changePage(page: number): void {
    this.page.set(page);
  }
}

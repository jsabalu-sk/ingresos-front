import { computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { EntryListQuery } from '../models/entry-request.model';

export const ENTRY_PAGE_SIZES = [5, 10, 20] as const;
const DEFAULT_PAGE_SIZE = 5;

/** Nombres de los query params: guardan la vista para volver desde el detalle. */
const QP = { page: 'pagina', limit: 'limite', order: 'pedido', document: 'documento' } as const;

export interface EntryFilters {
  readonly orderNumber: string;
  readonly providerDocument: string;
}

/** Página y filtros de una lista de solicitudes, guardados en la URL. `fixed`: params que se envían siempre. */
export function entryListParams(fixed: () => Params = () => ({})) {
  const route = inject(ActivatedRoute);
  const router = inject(Router);
  const params = toSignal(route.queryParamMap, { requireSync: true });

  const query = computed<EntryListQuery>(() => {
    const p = params();
    const page = Number(p.get(QP.page));
    const limit = Number(p.get(QP.limit));
    return {
      page: Number.isInteger(page) && page > 0 ? page : 1,
      limit: (ENTRY_PAGE_SIZES as readonly number[]).includes(limit) ? limit : DEFAULT_PAGE_SIZE,
      orderNumber: p.get(QP.order) ?? undefined,
      providerDocument: p.get(QP.document) ?? undefined,
    };
  });

  const navigate = (changes: Params): void => {
    void router.navigate([], {
      relativeTo: route,
      queryParams: { ...fixed(), ...changes },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  };

  return {
    params,
    query,
    hasFilters: computed(() => !!query().orderNumber || !!query().providerDocument),
    /** Cambia params propios de la página y vuelve a la primera. */
    change: (changes: Params) => navigate({ ...changes, [QP.page]: 1 }),
    filter: ({ orderNumber, providerDocument }: EntryFilters) =>
      navigate({
        [QP.order]: orderNumber.trim() || null,
        [QP.document]: providerDocument.trim() || null,
        [QP.page]: 1,
      }),
    clear: () => navigate({ [QP.order]: null, [QP.document]: null, [QP.page]: 1 }),
    goToPage: (page: number) => navigate({ [QP.page]: page }),
    changePageSize: (limit: number) => navigate({ [QP.limit]: limit, [QP.page]: 1 }),
  };
}

import { computed, inject } from '@angular/core';
import { errorStatus } from '@core/api/http-error';
import { trayProfileLabel } from '@core/config/profiles';
import { EntryTypeCatalog } from '@core/entry-types/entry-type-catalog.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import { reviewsDocuments, reviewsPeople } from '../models/entry-request.model';
import { EntryRequestRepository } from './entry-request.repository';

/** Solicitud abierta desde una bandeja: detalle, documentos y datos derivados que comparten las pantallas. */
export function entryTrayState(trayId: () => string) {
  const repository = inject(EntryRequestRepository);
  const entryTypes = inject(EntryTypeCatalog);

  const detail = tenantResource({ params: trayId, stream: (id) => repository.detail(id) });
  const documents = tenantResource({ params: trayId, stream: (id) => repository.documents(id) });

  return {
    detail,
    documents,
    notFound: computed(() => errorStatus(detail.error()) === 404),
    /** Los aprobadores solo revisan; no cargan documentos. */
    isApprover: computed(() => detail.value()?.trayType === 'approver'),
    /**
     * Si este perfil carga requisitos y personas: Contratista → solo el proveedor; visitas → solo el responsable
     * (`completedBy` del tipo de ingreso). Si el tipo no está configurado, se usa `tray_type = uploader`.
     */
    canUpload: computed(() => {
      const request = detail.value();
      if (!request || request.trayType === 'approver') return false;
      const config = entryTypes.find(request.tipo);
      return config ? request.perfil === config.completedBy : request.trayType === 'uploader';
    }),
    /** Ve a las personas: el solicitante y los revisores de requisitos de persona (SMA no). */
    canSeePeople: computed(() => {
      const request = detail.value();
      if (!request) return false;
      return request.trayType !== 'approver' || reviewsPeople(request.perfil);
    }),
    /** Ve los documentos (Requisitos): el solicitante y los revisores de documentos (Salud no). */
    canSeeDocuments: computed(() => {
      const request = detail.value();
      if (!request) return false;
      return request.trayType !== 'approver' || reviewsDocuments(request.perfil);
    }),
    /** Quién completa la solicitud (p. ej. "Proveedor"), para el aviso de solo lectura. */
    completedByLabel: computed(() => {
      const config = entryTypes.find(detail.value()?.tipo);
      return config ? trayProfileLabel(config.completedBy) : '';
    }),
    /** Query params para volver a la bandeja del mismo perfil. */
    backParams: computed(() => {
      const perfil = detail.value()?.perfil;
      return perfil ? { perfil } : {};
    }),
  };
}

export type EntryTrayState = ReturnType<typeof entryTrayState>;

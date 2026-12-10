import { InMemoryCrudRepository } from '@core/data';
import { Id } from '@core/models';
import {
  CreateIngresoDto,
  INGRESO_ESTADOS,
  Ingreso,
  UpdateIngresoDto,
} from '../models/ingreso.model';
import { IngresosRepository } from './ingresos.repository';

const CONCEPTOS = [
  'Venta de servicios',
  'Cobro de factura',
  'Alquiler de local',
  'Venta de mercadería',
  'Comisión',
];

export class MockIngresosRepository
  extends InMemoryCrudRepository<Ingreso, CreateIngresoDto, UpdateIngresoDto>
  implements IngresosRepository
{
  protected seed(tenantId: Id): Ingreso[] {
    const base = tenantId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    return Array.from({ length: 23 }, (_, i): Ingreso => {
      const n = base + i * 37;
      return {
        id: `${tenantId}-ing-${i + 1}`,
        fecha: new Date(Date.UTC(2026, 10, (i % 28) + 1)).toISOString().slice(0, 10),
        concepto: `${CONCEPTOS[n % CONCEPTOS.length]} #${i + 1}`,
        monto: Math.round(((n * 97) % 500000) + 10000) / 100,
        estado: i % 7 === 3 ? INGRESO_ESTADOS.ANULADO : INGRESO_ESTADOS.REGISTRADO,
      };
    });
  }
}

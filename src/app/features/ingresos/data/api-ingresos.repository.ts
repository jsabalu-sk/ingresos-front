import { ApiCrudRepository } from '@core/data';
import { CreateIngresoDto, Ingreso, UpdateIngresoDto } from '../models/ingreso.model';
import { IngresosRepository } from './ingresos.repository';

export class ApiIngresosRepository
  extends ApiCrudRepository<Ingreso, CreateIngresoDto, UpdateIngresoDto>
  implements IngresosRepository
{
  protected readonly resource = 'ingresos';
}

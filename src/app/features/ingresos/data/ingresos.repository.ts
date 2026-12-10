import { CrudRepository } from '@core/data';
import { CreateIngresoDto, Ingreso, UpdateIngresoDto } from '../models/ingreso.model';

export abstract class IngresosRepository extends CrudRepository<
  Ingreso,
  CreateIngresoDto,
  UpdateIngresoDto
> {}

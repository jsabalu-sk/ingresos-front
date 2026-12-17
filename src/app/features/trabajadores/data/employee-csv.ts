import { PERSON_DOCUMENT_TYPES, Person, documentRule } from '@core/people';

/** Columna del archivo de carga masiva: cabecera, título en Excel, formato y ejemplos. */
export interface EmployeeCsvColumn {
  readonly header: string;
  readonly label: string;
  readonly required: boolean;
  readonly format: string;
  /** Las dos filas de ejemplo de la plantilla. */
  readonly examples: readonly [string, string];
}

/** Columnas del archivo, en orden; de aquí sale la plantilla Excel. */
export const EMPLOYEE_CSV_COLUMNS: readonly EmployeeCsvColumn[] = [
  {
    header: 'tipo_documento',
    label: 'Tipo de documento',
    required: true,
    format: PERSON_DOCUMENT_TYPES.map((t) => t.value).join(', '),
    examples: ['DNI', 'CE'],
  },
  {
    header: 'numero_documento',
    label: 'Número de documento',
    required: true,
    format: PERSON_DOCUMENT_TYPES.map((t) => `${t.value}: ${t.hint}`).join(' · '),
    examples: ['70000001', '001234567'],
  },
  {
    header: 'nombres',
    label: 'Nombres',
    required: true,
    format: 'Mínimo 2 letras',
    examples: ['Ana María', 'Carlos'],
  },
  {
    header: 'apellido_paterno',
    label: 'Apellido paterno',
    required: true,
    format: 'Mínimo 2 letras',
    examples: ['Torres', 'Gómez'],
  },
  {
    header: 'apellido_materno',
    label: 'Apellido materno',
    required: false,
    format: 'Puede quedar vacío',
    examples: ['Rojas', ''],
  },
];

/** Fila del archivo ya leída: la persona o el motivo por el que no se puede enviar. */
export interface EmployeeCsvRow {
  /** Número de fila en el archivo (sin contar la cabecera). */
  readonly fila: number;
  readonly persona: Person;
  readonly error: string | null;
}

/** Lee el CSV (`;` o `,`, con o sin cabecera) y valida cada fila. */
export function parseEmployeeCsv(content: string): readonly EmployeeCsvRow[] {
  const lines = content
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim());
  if (!lines.length) return [];
  const separator = lines[0].split(';').length >= lines[0].split(',').length ? ';' : ',';
  return parseEmployeeRows(lines.map((line) => splitLine(line, separator)));
}

/** Valida filas ya separadas en celdas (CSV o Excel): salta la cabecera y las filas vacías, marca repetidos. */
export function parseEmployeeRows(rows: readonly (readonly string[])[]): readonly EmployeeCsvRow[] {
  const filled = rows
    .map((cells) => cells.map((cell) => cell.trim()))
    .filter((cells) => cells.some(Boolean));
  if (!filled.length) return [];
  // Cabecera técnica (CSV: tipo_documento) o título de la plantilla Excel (Tipo de documento).
  const first = normalize(filled[0][0] ?? '');
  const hasHeader = [EMPLOYEE_CSV_COLUMNS[0].header, EMPLOYEE_CSV_COLUMNS[0].label].some(
    (name) => normalize(name) === first,
  );
  const seen = new Set<string>();
  return filled.slice(hasHeader ? 1 : 0).map((cells, index) => {
    const row = toRow(cells, index + 1);
    const key = `${row.persona.tipoDocumento}:${row.persona.numeroDocumento}`;
    if (row.error) return row;
    if (seen.has(key)) return { ...row, error: 'Documento repetido en el archivo.' };
    seen.add(key);
    return row;
  });
}

function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '');
}

function toRow(cells: readonly string[], fila: number): EmployeeCsvRow {
  const [tipo = '', numero = '', nombre = '', paterno = '', materno = ''] = cells;
  const rule = PERSON_DOCUMENT_TYPES.find((r) =>
    [r.value, r.label].some((name) => name.toLowerCase() === tipo.toLowerCase()),
  );
  const persona: Person = {
    tipoDocumento: rule?.value ?? tipo,
    numeroDocumento: numero,
    nombre,
    apellidoPaterno: paterno,
    apellidoMaterno: materno,
  };
  return { fila, persona, error: rowError(persona) };
}

function rowError(persona: Person): string | null {
  const rule = documentRule(PERSON_DOCUMENT_TYPES, persona.tipoDocumento);
  if (!rule) return `Tipo de documento no válido (${persona.tipoDocumento || 'vacío'}).`;
  if (!rule.pattern.test(persona.numeroDocumento)) return `${rule.label}: ${rule.hint}.`;
  if (persona.nombre.length < 2) return 'Faltan los nombres.';
  if (persona.apellidoPaterno.length < 2) return 'Falta el apellido paterno.';
  return null;
}

/** Separa una línea respetando comillas dobles ("Pérez; Ruiz"). */
function splitLine(line: string, separator: string): string[] {
  const cells: string[] = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === separator && !quoted) {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

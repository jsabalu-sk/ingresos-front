import type { DataValidation, Workbook as ExcelWorkbook, Worksheet } from 'exceljs';
import { PERSON_DOCUMENT_TYPES } from '@core/people';
import { EMPLOYEE_CSV_COLUMNS } from './employee-csv';

/** Hoja con los datos que se leen al subir el archivo. */
const DATA_SHEET = 'Trabajadores';
/** Filas con lista desplegable de tipo de documento. */
const DATA_ROWS = 1000;
/** Filas vacías con que nace la tabla (crece sola al escribir debajo). */
const TABLE_ROWS = 200;

/** `dataValidations` existe en exceljs pero no está en sus tipos. */
type SheetWithValidations = Worksheet & {
  dataValidations: { add(range: string, validation: DataValidation): void };
};

const COLOR = {
  brand: 'FF102D55',
  brandSoft: 'FF3A5A85',
  white: 'FFFFFFFF',
} as const;

// exceljs pesa ~1 MB: se carga solo al descargar o leer un Excel.
async function newWorkbook(): Promise<ExcelWorkbook> {
  const mod = await import('exceljs');
  // Paquete CommonJS: según el empaquetador las clases llegan en `default` o en la raíz.
  const excel = mod.default ?? mod;
  return new excel.Workbook();
}

/** Plantilla .xlsx: una hoja "Trabajadores" con la tabla, filas de ejemplo, lista de tipos y documento como texto. */
export async function buildEmployeeTemplate(): Promise<Blob> {
  const workbook = await newWorkbook();
  workbook.creator = 'Ingresos';
  addDataSheet(workbook.addWorksheet(DATA_SHEET));
  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

/** Celdas (como texto) de la hoja "Trabajadores", o de la primera si no existe; sin filas vacías. */
export async function readEmployeeExcel(file: Blob): Promise<string[][]> {
  const workbook = await newWorkbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const sheet = workbook.getWorksheet(DATA_SHEET) ?? workbook.worksheets[0];
  if (!sheet) return [];
  const rows: string[][] = [];
  sheet.eachRow((row) => {
    rows.push(EMPLOYEE_CSV_COLUMNS.map((_, i) => row.getCell(i + 1).text ?? ''));
  });
  return rows;
}

/** Hoja de datos como tabla de Excel: filas a rayas, filtros, y crece sola al escribir debajo. */
function addDataSheet(sheet: Worksheet): void {
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  // Anchos y formato por columna; los títulos los pone la tabla.
  sheet.columns = EMPLOYEE_CSV_COLUMNS.map((_, i) => ({
    width: i === 0 ? 24 : 28,
    // Número de documento como texto: Excel no quita los ceros a la izquierda.
    style: i === 1 ? { numFmt: '@' } : {},
  }));

  sheet.addTable({
    name: 'Trabajadores',
    ref: 'A1',
    headerRow: true,
    style: { theme: 'TableStyleMedium2', showRowStripes: true },
    columns: EMPLOYEE_CSV_COLUMNS.map((column) => ({
      name: column.required ? column.label : `${column.label} (opcional)`,
      filterButton: true,
    })),
    // Dos filas de ejemplo y el resto vacías para escribir.
    rows: [
      EMPLOYEE_CSV_COLUMNS.map((column) => column.examples[0]),
      EMPLOYEE_CSV_COLUMNS.map((column) => column.examples[1]),
      ...Array.from({ length: TABLE_ROWS - 2 }, () => EMPLOYEE_CSV_COLUMNS.map(() => '')),
    ],
  });

  const header = sheet.getRow(1);
  header.height = 30;
  // Sin notas en los títulos: exceljs las escribe después de la tabla y Excel borra la tabla al "reparar".
  header.eachCell((cell, col) => {
    const column = EMPLOYEE_CSV_COLUMNS[col - 1];
    cell.font = { bold: true, color: { argb: COLOR.white } };
    // Obligatorias en azul de la marca; la opcional, más clara.
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: column.required ? COLOR.brand : COLOR.brandSoft },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  });

  const types = PERSON_DOCUMENT_TYPES.map((t) => t.value);
  // Un solo rango: celda por celda exceljs genera rangos que se pisan (ordena A10 antes que A2).
  (sheet as SheetWithValidations).dataValidations.add(`A2:A${DATA_ROWS + 1}`, {
    type: 'list',
    allowBlank: true,
    formulae: [`"${types.join(',')}"`],
    showErrorMessage: true,
    errorTitle: 'Tipo de documento',
    error: `Elige uno de la lista: ${types.join(', ')}.`,
  });
}

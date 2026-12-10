export type ColumnType = 'text' | 'number' | 'currency' | 'date';

export type ColumnAlign = 'left' | 'center' | 'right';

export interface TableColumn<T> {
  readonly key: Extract<keyof T, string>;
  readonly header: string;
  readonly type?: ColumnType;
  readonly align?: ColumnAlign;
  readonly format?: (row: T) => string;
}

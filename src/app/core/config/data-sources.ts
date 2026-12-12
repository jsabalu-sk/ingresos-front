/** Fuentes que aún pueden simularse (no tienen servicio en el backend). Lo integrado usa siempre la API. */
export const DATA_SOURCES = {
  ACCOUNT_RECOVERY: 'accountRecovery',
  INGRESOS: 'ingresos',
  ENTRY_HISTORY: 'entryHistory',
  ENTRY_ADMIN: 'entryAdmin',
} as const;

export type DataSource = (typeof DATA_SOURCES)[keyof typeof DATA_SOURCES];

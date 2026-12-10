/** Código HTTP de un error (ApiError directo o envuelto en `cause` por los recursos de Angular). */
export function errorStatus(error: unknown): number | undefined {
  const value = error as { status?: number; cause?: { status?: number } } | undefined;
  return value?.status ?? value?.cause?.status;
}

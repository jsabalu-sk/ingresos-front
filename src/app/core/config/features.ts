export const FEATURES = {
  INGRESOS: 'ingresos',
} as const;

export type FeatureKey = (typeof FEATURES)[keyof typeof FEATURES];

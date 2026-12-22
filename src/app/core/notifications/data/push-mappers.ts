import { asJson, text } from '@core/data/json-utils';

/** Cuerpo de POST /notifications/push/subscriptions (CreatePushSubscriptionDto). */
export interface CreatePushSubscriptionDto {
  readonly endpoint: string;
  readonly keys: { readonly p256dh: string; readonly auth: string };
  readonly user_agent?: string;
}

/** Cuerpo de POST /notifications/push/subscriptions/remove (RemovePushSubscriptionDto). */
export interface RemovePushSubscriptionDto {
  readonly endpoint: string;
}

/** Convierte la suscripción del navegador al cuerpo que pide el backend. */
export function toCreatePushSubscriptionDto(
  subscription: PushSubscriptionJSON,
  userAgent: string,
): CreatePushSubscriptionDto {
  return {
    endpoint: subscription.endpoint ?? '',
    keys: {
      p256dh: subscription.keys?.['p256dh'] ?? '',
      auth: subscription.keys?.['auth'] ?? '',
    },
    user_agent: userAgent,
  };
}

/** Lee la clave pública de la respuesta `{ publicKey }`. */
export function toPublicKey(body: unknown): string {
  return text(asJson(body)['publicKey']) ?? '';
}

/** Convierte la clave pública (base64url) a los bytes que pide el navegador. */
export function toKeyBytes(key: string): Uint8Array<ArrayBuffer> {
  const base64 = key.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

/** Indica si la suscripción se creó con esa clave (si el backend la cambia, hay que suscribirse de nuevo). */
export function sameKey(current: ArrayBuffer | null, expected: Uint8Array): boolean {
  if (!current) return false;
  const bytes = new Uint8Array(current);
  return bytes.length === expected.length && bytes.every((byte, i) => byte === expected[i]);
}

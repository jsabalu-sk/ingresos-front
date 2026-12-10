import { asJson } from '@core/data/json-utils';
import { DashboardSummary } from '../models/dashboard.model';

/** Convierte un conteo que llega como texto ("4") o número; lo inválido cuenta 0. */
function count(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// GET /entry-dashboard/stack/{tray_profile} → { totalRequests, totalRequestsPending, totalRequestsInReview,
// totalRequestsApproved, totalRequestsObserved } (todos como texto).
export function toDashboardSummary(body: unknown): DashboardSummary {
  const data = asJson(body);
  return {
    total: count(data['totalRequests']),
    pending: count(data['totalRequestsPending']),
    inReview: count(data['totalRequestsInReview']),
    approved: count(data['totalRequestsApproved']),
    observed: count(data['totalRequestsObserved']),
  };
}

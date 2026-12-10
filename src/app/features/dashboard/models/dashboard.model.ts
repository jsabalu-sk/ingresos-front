/** Conteos de solicitudes de una bandeja (`entry-dashboard/stack/{tray_profile}`). */
export interface DashboardSummary {
  readonly total: number;
  readonly pending: number;
  readonly inReview: number;
  readonly approved: number;
  readonly observed: number;
}

import { Injectable, inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { Observable, catchError, map, of } from 'rxjs';
import { APP_PATHS } from '@core/config/app-paths';
import { Id } from '@core/models';
import { ToastService } from '@core/services/toast.service';
import { CompanyService } from '@core/tenant/company.service';
import { NotificationCenterService } from './notification-center.service';
import { internalPath } from './notification-link';
import { NotificationTarget } from './notification.model';

/** Mensaje de sw.js al tocar un aviso con la web abierta. */
interface NavigateMessage extends NotificationTarget {
  readonly type: 'push-navigate';
}

/** Abre la pantalla de un aviso, con o sin sesión. */
@Injectable({ providedIn: 'root' })
export class NotificationNavigatorService {
  private readonly router = inject(Router);
  private readonly center = inject(NotificationCenterService);
  private readonly companies = inject(CompanyService);
  private readonly toast = inject(ToastService);
  /** Aviso abierto sin sesión: se retoma después del login. */
  private pending: NotificationTarget | null = null;

  /** Escucha los avisos tocados en el sistema operativo mientras la web está abierta. */
  start(): void {
    globalThis.navigator?.serviceWorker?.addEventListener(
      'message',
      ({ data }: MessageEvent<NavigateMessage | null>) => {
        if (data?.type === 'push-navigate') this.open(data);
      },
    );
  }

  /** Marca el aviso como leído y abre su pantalla. */
  open(target: NotificationTarget): void {
    this.resolve(target).subscribe((tree) => void this.router.navigateByUrl(tree));
  }

  /** Decide a dónde ir: la pantalla del aviso, el login de su empresa o la pantalla actual si es de otra empresa. */
  resolve(target: NotificationTarget): Observable<UrlTree> {
    const owner = this.center.owner();
    if (!owner) {
      this.pending = target;
      return this.loginOf(target.companyId ?? '');
    }
    if (target.companyId && target.companyId !== owner.companyId) {
      this.toast.warning(
        'Este aviso es de otra empresa. Cierra sesión e ingresa a esa empresa para verlo.',
      );
      return of(this.router.parseUrl(this.router.url));
    }
    this.markRead(target);
    return of(this.router.parseUrl(internalPath(target.url)));
  }

  /** Ruta a abrir tras el login: la del aviso pendiente, si es de la empresa elegida, o el inicio. */
  takePendingPath(): string {
    const pending = this.pending;
    this.pending = null;
    if (!pending) return APP_PATHS.home;
    const sameCompany =
      !pending.companyId || pending.companyId === this.center.owner()?.companyId;
    if (!sameCompany) return APP_PATHS.home;
    this.markRead(pending);
    return internalPath(pending.url);
  }

  /** El aviso del sistema operativo puede llegar sin id: entonces no se marca. */
  private markRead({ id }: NotificationTarget): void {
    if (id) void this.center.markRead([id]);
  }

  /** Deja elegida la empresa del aviso y va a su login; si no se encuentra, a la búsqueda de empresa. */
  private loginOf(companyId: Id): Observable<UrlTree> {
    const search = this.router.parseUrl(APP_PATHS.searchTenant);
    if (!companyId) return of(search);
    return this.companies.list().pipe(
      map((companies) => {
        const company = companies.find((c) => String(c.id) === companyId);
        if (!company) return search;
        this.companies.select(company);
        return this.router.parseUrl(APP_PATHS.login);
      }),
      catchError(() => of(search)),
    );
  }
}

/** Ruta que abre sw.js al tocar un aviso con la web cerrada: siempre redirige. */
export const openNotificationGuard: CanActivateFn = ({ queryParamMap }) =>
  inject(NotificationNavigatorService).resolve({
    id: queryParamMap.get('aviso') ?? '',
    url: queryParamMap.get('ruta') ?? '',
    companyId: queryParamMap.get('empresa') ?? '',
  });

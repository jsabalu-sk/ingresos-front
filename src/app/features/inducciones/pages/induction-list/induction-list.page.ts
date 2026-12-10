import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import { ButtonComponent, PageTitleComponent, SpinnerComponent } from '@shared/ui';
import { InductionStatusComponent } from '../../components/induction-status/induction-status.component';
import { InductionRepository } from '../../data/induction.repository';
import { typeLabel } from '../../models/induction.model';

@Component({
  selector: 'app-induction-list-page',
  imports: [
    RouterLink,
    PageTitleComponent,
    ButtonComponent,
    SpinnerComponent,
    InductionStatusComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './induction-list.page.html',
})
export class InductionListPage {
  private readonly repository = inject(InductionRepository);

  protected readonly paths = APP_PATHS;
  protected readonly typeLabel = typeLabel;
  protected readonly inductions = rxResource({ stream: () => this.repository.list() });

  protected readonly items = computed(() =>
    this.inductions.hasValue() ? this.inductions.value() : [],
  );
  protected readonly totalLabel = computed(() => {
    const total = this.items().length;
    return total === 1 ? '1 registro' : `${total} registros`;
  });
}

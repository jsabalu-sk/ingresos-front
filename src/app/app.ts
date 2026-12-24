import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastContainerComponent } from '@shared/ui';
import { AppNoticeComponent } from './layout/components/app-notice/app-notice.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AppNoticeComponent, ToastContainerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
})
export class App {}

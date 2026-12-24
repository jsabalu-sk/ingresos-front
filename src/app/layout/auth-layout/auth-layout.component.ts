import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

interface ProcessStep {
  readonly number: string;
  readonly label: string;
}

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'safe-area flex min-h-dvh bg-white' },
  templateUrl: './auth-layout.component.html',
})
export class AuthLayoutComponent {
  protected readonly year = new Date().getFullYear();
  protected readonly processSteps: readonly ProcessStep[] = [
    { number: '01', label: 'Crea tu solicitud' },
    { number: '02', label: 'Consulta su estado' },
    { number: '03', label: 'Continúa tu proceso' },
  ];
}

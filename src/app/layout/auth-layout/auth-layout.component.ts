import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { IconComponent, IconName } from '@shared/ui';

interface ProcessStep {
  readonly icon: IconName;
  readonly label: string;
  readonly detail: string;
}

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, NgTemplateOutlet, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'access safe-area flex min-h-dvh flex-col xl:flex-row' },
  templateUrl: './auth-layout.component.html',
})
export class AuthLayoutComponent {
  protected readonly year = new Date().getFullYear();
  protected readonly processSteps: readonly ProcessStep[] = [
    {
      icon: 'file-plus',
      label: 'Crea tu solicitud',
      detail: 'Registra los datos de tu ingreso.',
    },
    {
      icon: 'clock',
      label: 'Consulta su estado',
      detail: 'Conoce el avance de cada solicitud.',
    },
    {
      icon: 'shield-check',
      label: 'Continúa tu proceso',
      detail: 'Accede a los siguientes pasos.',
    },
  ];
}

import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type StepState = 'current' | 'pending' | 'done';

export interface Step {
  readonly label: string;
  readonly state: StepState;
}

const CIRCLE: Record<StepState, string> = {
  current: 'bg-primary text-white',
  done: 'bg-primary-soft text-primary',
  pending: 'bg-step-idle text-step-idle-ink',
};

const LABEL: Record<StepState, string> = {
  current: 'font-bold text-primary',
  done: 'font-semibold text-primary',
  pending: 'font-semibold text-step-idle-ink',
};

@Component({
  selector: 'app-steps',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './steps.component.html',
})
export class StepsComponent {
  readonly steps = input.required<readonly Step[]>();

  protected readonly circle = CIRCLE;
  protected readonly label = LABEL;
}

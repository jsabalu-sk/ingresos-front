import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ModalTexts } from '@core/config/modal-texts';
import { FormFieldComponent, ModalComponent } from '@shared/ui';

/** Pide el comentario obligatorio de una observación (documento o solicitud) y lo emite al guardar. */
@Component({
  selector: 'app-review-comment-modal',
  imports: [ReactiveFormsModule, ModalComponent, FormFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './review-comment-modal.component.html',
})
export class ReviewCommentModalComponent {
  readonly open = model(false);
  readonly texts = input.required<ModalTexts>();
  /** Qué se observa (ej. el nombre del requisito). */
  readonly subject = input('');
  readonly busy = input(false);
  readonly placeholder = input('Escribe el motivo de la observación');
  readonly confirmed = output<string>();

  protected readonly comment = new FormControl('', { nonNullable: true });
  private readonly value = toSignal(this.comment.valueChanges, { initialValue: '' });
  protected readonly submitted = signal(false);
  protected readonly error = computed(() =>
    this.submitted() && !this.value().trim() ? (this.texts().error ?? null) : null,
  );

  constructor() {
    // Cada vez que se abre empieza vacío.
    effect(() => {
      if (this.open()) {
        this.comment.reset('');
        this.submitted.set(false);
      }
    });
  }

  protected save(): void {
    this.submitted.set(true);
    const text = this.comment.value.trim();
    if (text && !this.busy()) this.confirmed.emit(text);
  }
}

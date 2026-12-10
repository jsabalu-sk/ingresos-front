import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder } from '@angular/forms';
import { catchError, debounceTime, filter, map, merge, of, switchMap, tap } from 'rxjs';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { ApiError } from '@core/models';
import { PersonFieldsComponent } from '@shared/forms/person-fields/person-fields.component';
import { personFormGroup } from '@shared/forms/person-fields/person-form';
import { ModalComponent } from '@shared/ui';
import { EntryRequestRepository } from '../../data/entry-request.repository';

/** Registra en la solicitud a una persona que ingresará (POST /entry-customers). */
@Component({
  selector: 'app-add-person-modal',
  imports: [ModalComponent, PersonFieldsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './add-person-modal.component.html',
})
export class AddPersonModalComponent {
  private readonly repository = inject(EntryRequestRepository);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly open = model(false);
  readonly trayId = input.required<string>();
  readonly saved = output<void>();

  protected readonly texts = MODAL_TEXTS.addPerson;
  protected readonly form = personFormGroup(this.fb);
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorText = signal<string | null>(null);
  /** Búsqueda por documento (POST /entry-customers/search): autocompleta a una persona ya registrada. */
  protected readonly lookup = signal<'idle' | 'searching' | 'found' | 'new'>('idle');
  /** Los nombres actuales vienen de la búsqueda (no los escribió el usuario). */
  private autofilled = false;

  constructor() {
    // Cada vez que se abre empieza vacío.
    effect(() => {
      if (this.open()) this.reset();
    });

    // Con un documento válido, busca si la persona ya existe y completa sus nombres.
    const { tipoDocumento, numeroDocumento } = this.form.controls;
    merge(tipoDocumento.valueChanges, numeroDocumento.valueChanges)
      .pipe(
        map(() => ({ tipo: tipoDocumento.value, numero: numeroDocumento.value.trim() })),
        tap(() => this.lookup.set('idle')),
        filter(({ numero }) => !!numero && numeroDocumento.valid),
        debounceTime(400),
        tap(() => this.lookup.set('searching')),
        switchMap(({ tipo, numero }) =>
          this.repository.findPerson(tipo, numero).pipe(catchError(() => of(null))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((person) => {
        if (!numeroDocumento.valid) return;
        if (!person) {
          // Si los nombres vinieron de otra persona encontrada antes, se limpian.
          if (this.autofilled) {
            this.form.patchValue(
              { nombre: '', apellidoPaterno: '', apellidoMaterno: '' },
              { emitEvent: false },
            );
            this.autofilled = false;
          }
          this.lookup.set('new');
          return;
        }
        this.form.patchValue(
          {
            nombre: person.nombre,
            apellidoPaterno: person.apellidoPaterno,
            apellidoMaterno: person.apellidoMaterno,
          },
          { emitEvent: false },
        );
        this.autofilled = true;
        this.lookup.set('found');
      });
  }

  protected close(): void {
    if (!this.saving()) this.open.set(false);
  }

  protected save(): void {
    this.submitted.set(true);
    if (this.saving()) return;
    if (this.form.invalid) {
      this.errorText.set(this.texts.error);
      return;
    }
    this.saving.set(true);
    this.errorText.set(null);
    this.repository
      .addPerson({ trayId: this.trayId(), persona: this.form.getRawValue() })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.open.set(false);
          this.saved.emit();
        },
        error: (error: ApiError) => {
          this.saving.set(false);
          this.errorText.set(error.message || 'No se pudo registrar a la persona.');
        },
      });
  }

  private reset(): void {
    this.form.reset();
    this.lookup.set('idle');
    this.autofilled = false;
    this.submitted.set(false);
    this.saving.set(false);
    this.errorText.set(null);
  }
}

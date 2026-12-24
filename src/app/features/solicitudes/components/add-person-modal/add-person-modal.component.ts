import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder } from '@angular/forms';
import { EMPTY, catchError, debounceTime, filter, map, merge, of, switchMap, tap } from 'rxjs';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { PersonFieldsComponent } from '@shared/forms/person-fields/person-fields.component';
import { personFormGroup } from '@shared/forms/person-fields/person-form';
import { SubmitState } from '@shared/forms/submit-state';
import { ModalComponent } from '@shared/ui';
import { EntryRequestRepository } from '../../data/entry-request.repository';
import { EntryPerson } from '../../models';

/** Registra en la solicitud a una persona que ingresará (POST /entry-customers) o, con `person`, edita sus datos (PATCH). */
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
  /** Persona a editar; sin ella, el modal agrega una nueva. */
  readonly person = input<EntryPerson | null>(null);
  readonly saved = output<void>();

  protected readonly texts = computed(() =>
    this.person() ? MODAL_TEXTS.editPerson : MODAL_TEXTS.addPerson,
  );
  protected readonly form = personFormGroup(this.fb);
  protected readonly submitted = signal(false);
  protected readonly submission = new SubmitState();
  /** Búsqueda por documento (POST /entry-customers/search): autocompleta a una persona ya registrada. */
  protected readonly lookup = signal<'idle' | 'searching' | 'found' | 'new'>('idle');
  /** Los nombres actuales vienen de la búsqueda (no los escribió el usuario). */
  private autofilled = false;

  constructor() {
    // Al abrir empieza vacío o con los datos de la persona; una recarga de fondo no pisa lo escrito.
    effect(() => {
      if (this.open()) untracked(() => this.reset());
    });

    // Con un documento válido, busca si la persona ya existe y completa sus nombres.
    const { tipoDocumento, numeroDocumento } = this.form.controls;
    merge(tipoDocumento.valueChanges, numeroDocumento.valueChanges)
      .pipe(
        map(() => ({ tipo: tipoDocumento.value, numero: numeroDocumento.value.trim() })),
        tap(() => this.lookup.set('idle')),
        filter(({ numero }) => !!numero && numeroDocumento.valid),
        debounceTime(400),
        switchMap(({ tipo, numero }) => {
          // Al editar, su propio documento no se busca: ya se tienen sus datos.
          const current = this.person()?.persona;
          if (current?.tipoDocumento === tipo && current.numeroDocumento === numero) return EMPTY;
          this.lookup.set('searching');
          return this.repository.findPerson(tipo, numero).pipe(catchError(() => of(null)));
        }),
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
    if (!this.submission.saving()) this.open.set(false);
  }

  protected save(): void {
    this.submitted.set(true);
    if (this.submission.saving()) return;
    if (this.form.invalid) {
      this.submission.setError(this.texts().error);
      return;
    }
    const persona = this.form.getRawValue();
    const person = this.person();
    const request = person
      ? this.repository.updatePerson(person.id, persona)
      : this.repository.addPerson({ trayId: this.trayId(), persona });
    this.submission.run(request, {
      fallbackError: 'No se pudo guardar a la persona.',
      backendStatuses: 'all',
      onSuccess: () => {
        this.open.set(false);
        this.saved.emit();
      },
    });
  }

  private reset(): void {
    this.form.reset(this.person()?.persona);
    this.lookup.set('idle');
    this.autofilled = false;
    this.submitted.set(false);
    this.submission.reset();
  }
}

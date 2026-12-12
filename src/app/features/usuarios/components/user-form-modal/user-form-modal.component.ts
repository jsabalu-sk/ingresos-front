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
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { ApiError, Company } from '@core/models';
import { USER_DOCUMENT_TYPES, documentRule } from '@core/people';
import { CompanyService } from '@core/tenant/company.service';
import { TenantService } from '@core/tenant/tenant.service';
import { controlError } from '@shared/forms/form-errors';
import { documentNumber, minTrimmedLength, revalidateOn } from '@shared/forms/validators';
import { Observable, of, switchMap } from 'rxjs';
import { FormFieldComponent, ModalComponent, SelectComponent, toSelectOptions } from '@shared/ui';
import { UsersRepository } from '../../data/users.repository';
import { SystemUser, UserDocument } from '../../models/system-user.model';

/** Modal "Nuevo usuario" (con contraseña) o "Editar usuario" (sin contraseña). */
@Component({
  selector: 'app-user-form-modal',
  imports: [ReactiveFormsModule, ModalComponent, FormFieldComponent, SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-form-modal.component.html',
})
export class UserFormModalComponent {
  private readonly repository = inject(UsersRepository);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly tenants = inject(TenantService);
  private readonly companies = inject(CompanyService);

  readonly open = model(false);
  /** Usuario a editar; null para crear uno nuevo. */
  readonly user = input<SystemUser | null>(null);
  readonly saved = output<void>();

  protected readonly editing = computed(() => this.user() !== null);
  protected readonly texts = computed(() =>
    this.editing() ? MODAL_TEXTS.editUser : MODAL_TEXTS.newUser,
  );
  /** Empresas de `systems/companies`; null mientras cargan. */
  protected readonly companyOptions = toSignal(this.companies.list(), { initialValue: null });
  protected readonly companySelectOptions = computed(() =>
    toSelectOptions(this.companyOptions() ?? [], (c) => c.id, (c) => c.nombre),
  );

  protected readonly form = this.fb.group({
    empresa: ['', Validators.required],
    nombre: ['', [Validators.required, minTrimmedLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    tipoDocumento: [USER_DOCUMENT_TYPES[0].value],
    // El documento que ya tiene el usuario se acepta tal cual (hay datos previos fuera de formato).
    numeroDocumento: [
      '',
      (control: AbstractControl) =>
        control.value === this.user()?.documentos[0]?.numero
          ? null
          : documentNumber(USER_DOCUMENT_TYPES)(control),
    ],
  });
  protected readonly documentTypes = USER_DOCUMENT_TYPES;
  private readonly tipo = toSignal(this.form.controls.tipoDocumento.valueChanges, {
    initialValue: this.form.controls.tipoDocumento.value,
  });
  protected readonly rule = computed(() => documentRule(USER_DOCUMENT_TYPES, this.tipo()));
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorText = signal<string | null>(null);

  constructor() {
    revalidateOn(this.form.controls.tipoDocumento, this.form.controls.numeroDocumento);
    // Cada vez que se abre: vacío para crear o con los datos del usuario para editar (sin contraseña).
    effect(() => {
      if (!this.open()) return;
      const user = this.user();
      const { password, empresa, tipoDocumento, numeroDocumento } = this.form.controls;
      for (const control of [password, empresa]) {
        if (user) control.disable();
        else control.enable();
      }
      // El documento solo se edita: al crear aún no hay id para POST /users/{id}/documents.
      for (const control of [tipoDocumento, numeroDocumento]) {
        if (user) control.enable();
        else control.disable();
      }
      const document = user?.documentos[0];
      this.form.reset({
        tipoDocumento: document?.tipo || USER_DOCUMENT_TYPES[0].value,
        numeroDocumento: document?.numero ?? '',
        empresa: this.tenants.current()?.id ?? '',
        nombre: user?.nombre ?? '',
        email: user?.email ?? '',
        password: '',
      });
      this.submitted.set(false);
      this.saving.set(false);
      this.errorText.set(null);
    });
  }

  protected fieldError(
    name: 'empresa' | 'nombre' | 'email' | 'password' | 'tipoDocumento' | 'numeroDocumento',
  ): string | null {
    return controlError(this.form.controls[name], this.submitted());
  }

  /** Envía el documento solo si se escribió uno distinto del que ya tiene. */
  private saveDocument(user: SystemUser, document: UserDocument): Observable<void> {
    const current = user.documentos[0];
    const unchanged = current?.tipo === document.tipo && current.numero === document.numero;
    if (!user.id || !document.numero || unchanged) return of(undefined);
    return this.repository.addDocuments(user.id, [document]);
  }

  protected close(): void {
    if (!this.saving()) this.open.set(false);
  }

  protected save(): void {
    this.submitted.set(true);
    if (this.saving() || this.form.invalid) return;

    const { empresa, nombre, email, password, tipoDocumento, numeroDocumento } =
      this.form.getRawValue();
    const user = this.user();
    const company = this.companyOptions()?.find((item) => item.id === empresa);
    if (!user && !company) return;
    const request = user?.id
      ? this.repository
          .update(user.id, { nombre, email })
          .pipe(
            switchMap(() =>
              this.saveDocument(user, { tipo: tipoDocumento, numero: numeroDocumento.trim() }),
            ),
          )
      : this.repository.create({ nombre, email, password }, schemaOf(company!));

    this.saving.set(true);
    this.errorText.set(null);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.open.set(false);
        this.saved.emit();
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.errorText.set(
          error.status === 400 && error.message ? error.message : (this.texts().error ?? null),
        );
      },
    });
  }
}

/** `schema_name` = `company_name` de la empresa elegida, tal como viene de GET systems/companies. */
function schemaOf(company: Company): string {
  return company.nombre;
}

/** Textos de un modal (`<app-modal [texts]>`). */
export interface ModalTexts {
  readonly title: string;
  /** Frase bajo el título. */
  readonly description?: string;
  /** Botón principal (derecha); si no hay, el modal solo muestra el secundario. */
  readonly primary?: string;
  /** Botón secundario (cerrar, cancelar, volver). */
  readonly secondary?: string;
  /** Texto del botón principal mientras trabaja ("Guardando…"). */
  readonly busy?: string;
  /** Toast al terminar bien. */
  readonly success?: string;
  /** Mensaje si faltan datos o algo falla. */
  readonly error?: string;
}

/** Catálogo con los textos de todos los modales de la app: se cambian aquí, no en cada pantalla. */
export const MODAL_TEXTS = {
  /** P-04 · tras crear una solicitud. */
  entryCreated: {
    title: 'Solicitud creada',
    description: 'Ahora completa los requisitos y las personas para enviarla a revisión.',
    primary: 'Completar ahora',
    secondary: 'Ir a la bandeja',
  },
  /** P-03 · salir del formulario con cambios. */
  discardChanges: {
    title: 'Descartar cambios',
    description: 'Tienes datos sin guardar. Si sales ahora, se perderán.',
    primary: 'Salir sin guardar',
    secondary: 'Seguir editando',
  },
  /** P-10 · cargar el documento de un requisito. */
  uploadDocument: {
    title: 'Cargar documento',
    primary: 'Guardar documento',
    secondary: 'Cerrar',
    busy: 'Guardando…',
    success: 'Documento cargado.',
    error: 'No se pudo subir el archivo',
  },
  /** P-10 · reemplazar el documento ya cargado. */
  replaceDocument: {
    title: 'Reemplazar documento',
    primary: 'Guardar documento',
    secondary: 'Cerrar',
    busy: 'Guardando…',
    success: 'Documento reemplazado.',
    error: 'No se pudo subir el archivo',
  },
  /** P-11 · el Gestor deshabilita a una persona (no se borra; sigue en la lista). */
  disablePeople: {
    title: '¿Deshabilitar personas?',
    description:
      'Seguirán en la lista como deshabilitadas y no podrán ingresar con esta solicitud.',
    primary: 'Deshabilitar',
    secondary: 'Cerrar',
    busy: 'Deshabilitando…',
    success: 'Personas deshabilitadas.',
    error: 'No se pudo deshabilitar a las personas. Inténtalo de nuevo.',
  },
  enablePeople: {
    title: '¿Habilitar personas?',
    description: 'Volverán a contar para la solicitud y podrán ingresar con ella.',
    primary: 'Habilitar',
    secondary: 'Cerrar',
    busy: 'Habilitando…',
    success: 'Personas habilitadas.',
    error: 'No se pudo habilitar a las personas. Inténtalo de nuevo.',
  },
  /** P-11 · registrar a una persona en la solicitud. */
  addPerson: {
    title: 'Agregar persona',
    description: 'Registra los datos de quien ingresará.',
    primary: 'Guardar persona',
    secondary: 'Cerrar',
    busy: 'Guardando…',
    success: 'Persona agregada.',
    error: 'Completa los datos obligatorios de la persona.',
  },
  /** P-11 · el solicitante corrige los datos de una persona ya agregada. */
  editPerson: {
    title: 'Editar datos de la persona',
    description: 'Corrige los datos para que coincidan con el documento SCTR.',
    primary: 'Guardar cambios',
    secondary: 'Cerrar',
    busy: 'Guardando…',
    success: 'Datos actualizados.',
    error: 'Completa los datos obligatorios de la persona.',
  },
  /** P-13 · revisor observa un documento (comentario obligatorio). */
  observeDocument: {
    title: 'Observar requisito',
    description: 'Indica qué debe corregir el solicitante.',
    primary: 'Guardar observación',
    secondary: 'Cerrar',
    busy: 'Guardando…',
    success: 'Documento observado.',
    error: 'El comentario es obligatorio.',
  },
  /** P-13 · revisor observa el requisito de una persona. */
  observePersonRequirement: {
    title: 'Observar requisito de persona',
    description: 'Indica qué debe corregir el solicitante.',
    primary: 'Guardar observación',
    secondary: 'Cerrar',
    busy: 'Guardando…',
    success: 'Requisito observado.',
    error: 'El comentario es obligatorio.',
  },
  /** P-13 · el Gestor observa el SEGURO de una persona (no figura o no coincide con el SCTR). */
  observeInsurance: {
    title: 'Observar seguro de la persona',
    description:
      'Indica qué no coincide con el SCTR. El solicitante deberá corregir los datos de la persona o cargar un SCTR que la incluya.',
    primary: 'Guardar observación',
    secondary: 'Cerrar',
    busy: 'Guardando…',
    success: 'Seguro observado.',
    error: 'El comentario es obligatorio.',
  },
  /** P-13 · aprobar sin haber aprobado todos los requisitos. */
  reviewPending: {
    title: 'Aún falta revisar requisitos',
    description:
      'Aprueba u observa todos los documentos y requisitos de personas a tu cargo antes de enviar tu revisión.',
    secondary: 'Cerrar',
  },
  /** P-12 · confirmar el envío a revisión. */
  submitRequest: {
    title: '¿Enviar a revisión?',
    description:
      'Completaste los requisitos obligatorios. La solicitud pasará a las etapas de revisión de tu empresa.',
    primary: 'Enviar',
    secondary: 'Cerrar',
    busy: 'Enviando…',
    success: 'Solicitud enviada a revisión.',
  },
  /** P-12 · enviar con requisitos pendientes. */
  /** Revisor: envía su revisión (mismo servicio `entry-trays/send` que el solicitante). */
  sendReview: {
    title: '¿Enviar tu revisión?',
    description:
      'Revisaste lo que te corresponde de esta solicitud. Se enviará tu revisión para que continúe el proceso.',
    primary: 'Enviar',
    secondary: 'Cerrar',
    busy: 'Enviando…',
    success: 'Revisión enviada.',
  },
  /** P-13 · el revisor envía su revisión con algo observado. */
  sendObservedReview: {
    title: '¿Enviar con observaciones?',
    description:
      'Hay documentos o requisitos de personas observados. Se enviará tu revisión para que el solicitante los corrija.',
    primary: 'Enviar',
    secondary: 'Cerrar',
    busy: 'Enviando…',
    success: 'Revisión enviada con observaciones.',
  },
  submitBlocked: {
    title: 'Aún no puedes enviar',
    description:
      'Completa los requisitos obligatorios de la solicitud y de las personas antes de enviar.',
    secondary: 'Cerrar',
  },
  /** P-13 · el solicitante intenta reenviar sin levantar todas las observaciones. */
  resubmitBlocked: {
    title: 'Debes subsanar las observaciones',
    description:
      'No puedes reenviar la solicitud con observaciones. Revisa Requisitos y Personas, corrige todo lo que figure como «Observado», completa lo que falte y vuelve a intentarlo.',
    secondary: 'Cerrar',
  },
  /** Solicitante · sale con la solicitud completa o corregida, sin enviarla. */
  leaveUnsentRequest: {
    title: 'Te falta enviar la solicitud',
    description:
      'Los requisitos están completos, pero la solicitud aún no se envió. Mientras no la envíes, no se podrá revisar.',
    primary: 'Enviar solicitud',
    secondary: 'Salir sin enviar',
  },
  /** Solicitante · sale después de cargar o corregir algo, pero aún le falta completar. */
  leaveIncompleteRequest: {
    title: 'La solicitud aún no se envió',
    description:
      'Lo que cargaste quedó guardado, pero todavía hay requisitos por completar o corregir. Complétalos y envía la solicitud para que se pueda revisar.',
    primary: 'Seguir completando',
    secondary: 'Salir sin enviar',
  },
  /** Revisor · sale después de aprobar u observar todo, sin enviar su revisión. */
  leaveUnsentReview: {
    title: 'Te falta enviar tu revisión',
    description:
      'Ya revisaste todo lo que te corresponde, pero aún no enviaste tu revisión. Mientras no la envíes, la solicitud no continuará.',
    primary: 'Enviar revisión',
    secondary: 'Salir sin enviar',
  },
  /** Revisor · sale con la revisión a medias (la frase la completa la página con lo que falta). */
  leavePartialReview: {
    title: 'Tu revisión está incompleta',
    primary: 'Seguir revisando',
    secondary: 'Salir sin enviar',
  },
  /** P-09 · documentos cargados para un mismo requisito. */
  requirementDocuments: {
    title: 'Documentos cargados',
    primary: 'Agregar documento',
    secondary: 'Cerrar',
  },
  /** P-09 · quitar uno de los documentos de un requisito. */
  removeEntryDocument: {
    title: '¿Quitar el documento?',
    description: 'Se eliminará de la solicitud y no se puede deshacer.',
    primary: 'Quitar documento',
    secondary: 'Cerrar',
    busy: 'Quitando…',
    success: 'Documento quitado.',
    error: 'No se pudo quitar el documento. Inténtalo de nuevo.',
  },
  /** Menú de usuario · vincular una cuenta de Google para entrar luego con Google. */
  linkGoogle: {
    title: 'Vincular cuenta de Google',
    description: 'Elige la cuenta de Google con la que quieres iniciar sesión en esta empresa.',
    secondary: 'Cancelar',
    success: 'Cuenta de Google vinculada. Ya puedes iniciar sesión con Google.',
    error: 'No se pudo vincular la cuenta de Google. Inténtalo de nuevo.',
  },
  /** Menú de usuario · pasos para instalar la app en iPhone o iPad. */
  installApp: {
    title: 'Instalar app',
    description: 'Agrega ingresa a la pantalla de inicio de tu iPhone o iPad.',
    secondary: 'Cerrar',
  },
  /** P-06 · nueva sociedad. */
  newOrganization: {
    title: 'Nueva sociedad',
    primary: 'Crear sociedad',
    secondary: 'Cerrar',
    busy: 'Guardando…',
    success: 'Sociedad creada correctamente.',
    error: 'No se pudo crear la sociedad. Inténtalo de nuevo.',
  },
  /** P-06 · nueva sede de una sociedad. */
  newLocation: {
    title: 'Nueva sede',
    primary: 'Crear sede',
    secondary: 'Cerrar',
    busy: 'Guardando…',
    success: 'Sede creada correctamente.',
    error: 'No se pudo crear la sede. Inténtalo de nuevo.',
  },
  /** P-08 · nueva empresa de la plataforma (súper admin). */
  newCompany: {
    title: 'Nueva empresa',
    primary: 'Crear empresa',
    secondary: 'Cerrar',
    busy: 'Guardando…',
    success: 'Empresa creada correctamente.',
    error: 'No se pudo crear la empresa. Inténtalo de nuevo.',
  },
  /** P-07 · nuevo usuario. */
  newUser: {
    title: 'Nuevo usuario',
    primary: 'Crear usuario',
    secondary: 'Cerrar',
    busy: 'Guardando…',
    success: 'Usuario creado correctamente.',
    error: 'No se pudo crear el usuario. Inténtalo de nuevo.',
  },
  /** P-14 · asociar un usuario a una sede con un perfil aprobador. */
  assignApprover: {
    title: 'Asociar usuario',
    description: 'Elige el usuario, la sede donde aprobará y su perfil.',
    primary: 'Asociar',
    secondary: 'Cancelar',
    busy: 'Asociando…',
    success: 'Usuario asociado a la sede correctamente.',
    error: 'No se pudo asociar el usuario. Inténtalo de nuevo.',
  },
  /** P-14 · Aprobadores: quitar una asociación usuario ↔ sede (el título y la descripción los arma la página). */
  deleteApprover: {
    title: '¿Quitar asociación?',
    primary: 'Quitar asociación',
    secondary: 'Cerrar',
    busy: 'Quitando…',
    success: 'Asociación eliminada.',
    error: 'No se pudo quitar la asociación. Inténtalo de nuevo.',
  },
  /** Administración de solicitudes: cambiar al aprobador de una etapa (el título lo arma el modal). */
  changeApprover: {
    title: 'Cambiar aprobador',
    description: 'El cambio aplica solo a esta solicitud.',
    primary: 'Cambiar aprobador',
    secondary: 'Cancelar',
    busy: 'Cambiando…',
    success: 'Aprobador cambiado.',
    error: 'No se pudo cambiar el aprobador. Inténtalo de nuevo.',
  },
  /** P-13 · quitar un documento ya guardado (el título lo arma la página). */
  removeRequirement: {
    title: '¿Quitar el documento?',
    description:
      'Se eliminará del sistema al guardar los cambios y eso no se puede deshacer. Si sales sin guardar, se mantiene.',
    primary: 'Quitar documento',
    secondary: 'Cerrar',
  },
  /** P-13 · volver un tipo de ingreso a su configuración inicial. */
  resetEntryType: {
    title: '¿Restaurar valores iniciales?',
    description:
      'Se perderán los cambios guardados de este tipo de ingreso: datos generales y secciones. Los documentos requeridos y los motivos se mantienen.',
    primary: 'Restaurar',
    secondary: 'Cerrar',
    busy: 'Restaurando…',
    success: 'Tipo de ingreso restaurado.',
    error: 'No se pudo restaurar el tipo de ingreso. Inténtalo de nuevo.',
  },
  /** P-07 · editar usuario (sin contraseña). */
  editUser: {
    title: 'Editar usuario',
    primary: 'Guardar cambios',
    secondary: 'Cerrar',
    busy: 'Guardando…',
    success: 'Usuario actualizado correctamente.',
    error: 'No se pudo actualizar el usuario. Inténtalo de nuevo.',
  },
  /** P-07 · ver y asignar roles de un usuario (el título lleva el nombre). */
  userRoles: {
    title: 'Roles del usuario',
    description: 'Roles activos y asignación de un rol nuevo.',
    primary: 'Asignar rol',
    secondary: 'Cerrar',
    busy: 'Asignando…',
    success: 'Rol asignado correctamente.',
    error: 'No se pudo asignar el rol. Inténtalo de nuevo.',
  },
  /** P-07 · eliminar usuario (el título lleva el nombre). */
  deleteUser: {
    title: '¿Eliminar usuario?',
    primary: 'Eliminar usuario',
    secondary: 'Cerrar',
    busy: 'Eliminando…',
    success: 'Usuario eliminado.',
    error: 'No se pudo eliminar el usuario. Inténtalo de nuevo.',
  },
  /** Inducciones · cerrar la evaluación (send-evaluation): ya no se puede editar. */
  finishInduction: {
    title: '¿Finalizar evaluación?',
    description:
      'La inducción quedará completada con el resultado guardado y ya no podrás cambiar la evidencia ni la evaluación.',
    primary: 'Finalizar',
    secondary: 'Cancelar',
    busy: 'Finalizando…',
    success: 'Inducción completada.',
    error: 'No se pudo finalizar la evaluación. Inténtalo de nuevo.',
  },
  /** P-16 · Garita: leer el DNI del trabajador con la cámara. */
  scanDni: {
    title: 'Escanear DNI',
    description:
      'Acerca el código QR o el código de barras del DNI. Al leerlo se registra la marca del trabajador.',
    secondary: 'Cancelar',
  },
  /** P-16 · Garita: escanear el DNI de un visitante (solo busca). */
  scanVisitorDni: {
    title: 'Escanear DNI',
    description:
      'Acerca el código QR o el código de barras del DNI. Al leerlo verás si el visitante puede ingresar.',
    secondary: 'Cancelar',
  },
  /** P-16 · Garita: registrar la marca de ingreso. */
  registerEntryMark: {
    title: '¿Registrar ingreso?',
    description: 'Se registrará la marca de ingreso de la persona con esta solicitud.',
    primary: 'Registrar ingreso',
    secondary: 'Cancelar',
    busy: 'Registrando…',
    success: 'Ingreso registrado.',
    error: 'No se pudo registrar el ingreso. Inténtalo de nuevo.',
  },
  registerDeniedMark: {
    title: '¿Registrar intento no autorizado?',
    description:
      'La persona no está autorizada con esta solicitud. Se registrará la marca como no autorizada.',
    primary: 'Registrar intento',
    secondary: 'Cancelar',
    busy: 'Registrando…',
    success: 'Intento no autorizado registrado.',
    error: 'No se pudo registrar la marca. Inténtalo de nuevo.',
  },
  /** P-20 · registrar un trabajador. */
  newEmployee: {
    title: 'Nuevo trabajador',
    description: 'Registra a una persona del personal de la empresa.',
    primary: 'Registrar trabajador',
    secondary: 'Cancelar',
    busy: 'Registrando…',
    success: 'Trabajador registrado.',
    error: 'Revisa los datos marcados.',
  },
  /** P-20 · carga masiva desde un archivo CSV. */
  bulkEmployees: {
    title: 'Carga masiva de trabajadores',
    description: 'Sube un archivo CSV con una persona por fila.',
    primary: 'Registrar trabajadores',
    secondary: 'Cerrar',
    busy: 'Registrando…',
    error: 'No se pudo hacer la carga. Inténtalo de nuevo.',
  },
  /** P-20 y P-07 · sedes de un trabajador o usuario (el título lleva el nombre; la frase la da la pantalla). */
  locationAssignments: {
    title: 'Sedes',
    description: 'Sedes en las que puede ingresar.',
    primary: 'Asignar sede',
    secondary: 'Cerrar',
    busy: 'Asignando…',
    success: 'Sede asignada.',
    error: 'No se pudo asignar la sede. Inténtalo de nuevo.',
  },
  /** P-20 · bloqueos de un trabajador (el título lleva el nombre). */
  employeeBlocks: {
    title: 'Bloqueos del trabajador',
    description: 'Mientras un bloqueo esté vigente, no podrá ingresar.',
    primary: 'Bloquear',
    secondary: 'Cerrar',
    busy: 'Bloqueando…',
    success: 'Trabajador bloqueado.',
    error: 'No se pudo registrar el bloqueo. Inténtalo de nuevo.',
  },
  /** P-21 · el solicitante pide una nueva fecha fin. */
  requestExtension: {
    title: 'Solicitar ampliación',
    description: 'Pide una nueva fecha fin para la solicitud. Administración la aprobará o rechazará.',
    primary: 'Enviar pedido',
    secondary: 'Cancelar',
    busy: 'Enviando…',
    success: 'Ampliación solicitada.',
    error: 'No se pudo solicitar la ampliación. Inténtalo de nuevo.',
  },
  /** P-21 · aprobar una ampliación (comentario obligatorio). */
  approveExtension: {
    title: 'Aprobar ampliación',
    description: 'La solicitud quedará vigente hasta la nueva fecha fin.',
    primary: 'Aprobar',
    secondary: 'Cancelar',
    busy: 'Aprobando…',
    success: 'Ampliación aprobada.',
    error: 'Escribe un comentario.',
  },
  /** P-21 · rechazar una ampliación (comentario obligatorio). */
  rejectExtension: {
    title: 'Rechazar ampliación',
    description: 'La solicitud mantiene su fecha fin actual.',
    primary: 'Rechazar',
    secondary: 'Cancelar',
    busy: 'Rechazando…',
    success: 'Ampliación rechazada.',
    error: 'Escribe el motivo del rechazo.',
  },
  /** P-20 · terminar un bloqueo antes de su fecha de fin. */
  resolveEmployeeBlock: {
    title: '¿Levantar el bloqueo?',
    description: 'El trabajador podrá volver a ingresar.',
    primary: 'Levantar bloqueo',
    secondary: 'Cancelar',
    busy: 'Levantando…',
    success: 'Bloqueo levantado.',
    error: 'No se pudo levantar el bloqueo. Inténtalo de nuevo.',
  },
  /** Plantilla antigua `ingresos` (sin servicio). */
  newIncome: {
    title: 'Nuevo ingreso',
    description: 'Formulario pendiente hasta tener el contrato del backend.',
    secondary: 'Cerrar',
  },
} as const satisfies Record<string, ModalTexts>;

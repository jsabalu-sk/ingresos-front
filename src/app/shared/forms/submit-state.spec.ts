import { Subject, of, throwError } from 'rxjs';
import { SubmitState, submitErrorMessage } from './submit-state';

describe('submitErrorMessage', () => {
  it('usa el mensaje del backend en un 400', () => {
    expect(submitErrorMessage({ status: 400, message: 'Ya existe.' }, 'Error')).toBe('Ya existe.');
  });

  it('usa el de respaldo en otros errores', () => {
    expect(submitErrorMessage({ status: 500, message: 'Internal' }, 'Error')).toBe('Error');
    expect(submitErrorMessage({ status: 400, message: '' }, 'Error')).toBe('Error');
  });
});

describe('SubmitState', () => {
  it('marca el guardado en curso y llama a onSuccess', () => {
    const state = new SubmitState();
    const request = new Subject<number>();
    const results: number[] = [];

    state.run(request, { onSuccess: (value) => results.push(value) });
    expect(state.saving()).toBe(true);

    request.next(7);
    expect(state.saving()).toBe(false);
    expect(results).toEqual([7]);
  });

  it('guarda el mensaje de error', () => {
    const state = new SubmitState();
    state.run(throwError(() => ({ status: 500, message: 'x' })), { fallbackError: 'No se pudo.' });
    expect(state.saving()).toBe(false);
    expect(state.errorText()).toBe('No se pudo.');
  });

  it('ignora un segundo envío mientras hay uno en curso', () => {
    const state = new SubmitState();
    let calls = 0;
    state.run(new Subject<void>());
    state.run(of(undefined), { onSuccess: () => calls++ });
    expect(calls).toBe(0);
  });

  it('muestra el mensaje del backend en los códigos indicados', () => {
    const state = new SubmitState();
    state.run(throwError(() => ({ status: 409, message: 'Duplicado' })), {
      fallbackError: 'No se pudo.',
      backendStatuses: [400, 409],
    });
    expect(state.errorText()).toBe('Duplicado');
  });

  it('usa errorMessage y llama a onError', () => {
    const state = new SubmitState();
    const seen: number[] = [];
    state.run(throwError(() => ({ status: 401, message: 'x' })), {
      errorMessage: (error) => (error.status === 401 ? 'Credenciales' : null),
      onError: (error) => seen.push(error.status),
    });
    expect(state.errorText()).toBe('Credenciales');
    expect(seen).toEqual([401]);
  });

  it('setError muestra un error propio', () => {
    const state = new SubmitState();
    state.setError('Revisa los campos.');
    expect(state.errorText()).toBe('Revisa los campos.');
  });

  it('reset limpia el error', () => {
    const state = new SubmitState();
    state.run(throwError(() => ({ status: 400, message: 'Mal' })));
    state.reset();
    expect(state.errorText()).toBeNull();
  });
});

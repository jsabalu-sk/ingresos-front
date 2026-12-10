import { Directive, TemplateRef, inject, input } from '@angular/core';

export interface CellContext<T> {
  $implicit: T;
}

@Directive({ selector: 'ng-template[appCell]' })
export class CellTemplateDirective<T = unknown> {
  readonly column = input.required<string>({ alias: 'appCell' });
  readonly template = inject<TemplateRef<CellContext<T>>>(TemplateRef);
}

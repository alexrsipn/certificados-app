import {
  Directive,
  TemplateRef,
  ViewContainerRef,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import { Permission } from './permissions';
import { SessionStore } from './session.store';

/**
 * Muestra el contenido solo si la sesión tiene el permiso (o alguno, si recibe un arreglo).
 * Uso: `*hasPermission="'folios.generar'"` o `*hasPermission="permisos; else sinAcceso"`.
 * Solo oculta en la UI: el servidor valida cada acción.
 */
@Directive({ selector: '[hasPermission]' })
export class HasPermissionDirective {
  readonly hasPermission = input.required<Permission | readonly Permission[]>();
  readonly hasPermissionElse = input<TemplateRef<unknown> | null>(null);

  private readonly session = inject(SessionStore);
  private readonly template = inject(TemplateRef<unknown>);
  private readonly container = inject(ViewContainerRef);

  private readonly allowed = computed(() => {
    const required = this.hasPermission();
    return typeof required === 'string'
      ? this.session.can(required)
      : this.session.canAny(required);
  });

  constructor() {
    effect(() => {
      const template = this.allowed() ? this.template : this.hasPermissionElse();
      this.container.clear();
      if (template) this.container.createEmbeddedView(template);
    });
  }
}

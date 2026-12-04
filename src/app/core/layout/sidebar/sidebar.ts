import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { initials } from '../../../shared/util/text';
import { SessionStore } from '../../auth/session.store';
import { NAV_SECTIONS, visibleNavSections } from '../navigation';

/**
 * Menú lateral: opciones por permiso y perfil de la sesión. En pantallas < `lg` es un panel
 * que abre y cierra el shell (`open`); en `lg` siempre está visible.
 */
@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
})
export class Sidebar {
  private readonly session = inject(SessionStore);
  private readonly injector = inject(Injector);
  private readonly nav = viewChild.required<ElementRef<HTMLElement>>('nav');

  /** Solo afecta a pantallas < `lg`. */
  readonly open = input(false);
  /** Se eligió una opción; el shell cierra el menú móvil. */
  readonly navigated = output<void>();

  protected readonly user = this.session.user;
  protected readonly userInitials = computed(() => initials(this.user()?.name ?? ''));
  protected readonly sections = computed(() =>
    visibleNavSections(NAV_SECTIONS, (permission) => this.session.can(permission)),
  );

  constructor() {
    // Al abrir el menú móvil, el foco entra al menú para poder recorrerlo con el teclado.
    effect(() => {
      if (!this.open()) return;
      afterNextRender(() => this.nav().nativeElement.querySelector('a')?.focus(), {
        injector: this.injector,
      });
    });
  }
}

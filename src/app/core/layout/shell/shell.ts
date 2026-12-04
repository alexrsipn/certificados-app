import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Sidebar } from '../sidebar/sidebar';
import { Topbar } from '../topbar/topbar';

/**
 * Layout autenticado: sidebar, topbar y contenido. Controla el menú móvil (< `lg`):
 * se abre con el botón del topbar y se cierra con Esc, el fondo, al elegir una opción o
 * al terminar una navegación. Abierto, el resto queda `inert` y sin scroll.
 * Al cambiar de ruta (no solo de filtros) el foco pasa al contenido.
 */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, Sidebar, Topbar],
  templateUrl: './shell.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeOnEscape()',
    '(window:resize)': 'closeOnDesktop()',
  },
})
export class Shell {
  private readonly menuButton = viewChild.required<ElementRef<HTMLButtonElement>>('menuButton');

  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private readonly injector = inject(Injector);

  protected readonly navOpen = signal(false);

  constructor() {
    const router = inject(Router);
    let path = pathOf(router.url);

    router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        this.closeNav();
        const next = pathOf(event.urlAfterRedirects);
        // La primera carga (path vacío o `/`) no mueve el foco.
        if (path !== '/' && path !== '' && next !== path) this.focusAfterRender(this.main);
        path = next;
      });

    effect((onCleanup) => {
      if (!this.navOpen()) return;
      const root = document.documentElement;
      const previous = root.style.overflow;
      root.style.overflow = 'hidden';
      onCleanup(() => (root.style.overflow = previous));
    });
  }

  /** El enlace "Saltar al contenido" no navega: con `<base href>` el ancla llevaría a `/`. */
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }

  protected closeOnDesktop(): void {
    // Desde `lg` el menú es fijo; si siguiera "abierto", el contenido quedaría inerte.
    if (window.innerWidth >= 1024) this.closeNav();
  }

  protected toggleNav(): void {
    this.navOpen.update((open) => !open);
  }

  protected closeNav(): void {
    this.navOpen.set(false);
  }

  protected closeOnEscape(): void {
    if (!this.navOpen()) return;
    this.closeNav();
    this.focusAfterRender(this.menuButton);
  }

  /** Espera al render para que el destino ya no esté `inert`. */
  private focusAfterRender(target: () => ElementRef<HTMLElement>): void {
    afterNextRender(() => target().nativeElement.focus(), { injector: this.injector });
  }
}

function pathOf(url: string): string {
  return url.split(/[?#]/)[0];
}

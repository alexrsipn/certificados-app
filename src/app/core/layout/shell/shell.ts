import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { SessionStore } from '../../auth/session.store';
import { NAV_SECTIONS, visibleNavSections } from '../navigation';

/**
 * Marcador del layout autenticado: menú por permisos, usuario y "Salir" sin diseño.
 * Se reemplaza por shell + sidebar + topbar en la subtarea de layout de la Fase 1.
 */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  private readonly session = inject(SessionStore);
  private readonly auth = inject(AuthService);

  protected readonly user = this.session.user;
  protected readonly sections = computed(() =>
    visibleNavSections(NAV_SECTIONS, (permission) => this.session.can(permission)),
  );

  protected logout(): void {
    this.auth.logout().subscribe();
  }
}

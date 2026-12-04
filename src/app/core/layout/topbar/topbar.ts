import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { SignatureStripe } from '../../../shared/ui/signature-stripe/signature-stripe';
import { initials } from '../../../shared/util/text';
import { AuthService } from '../../auth/auth.service';
import { SessionStore } from '../../auth/session.store';
import { APP_CONFIG } from '../../config/app-config.token';
import { Breadcrumb, buildBreadcrumbs } from '../breadcrumb';
import { QueryMemory } from '../query-memory';

/**
 * Barra superior: breadcrumb de la ruta activa, insignia de ambiente (oculta en producción),
 * usuario y "Salir". El shell proyecta el botón del menú móvil con el atributo `topbarStart`.
 */
@Component({
  selector: 'app-topbar',
  imports: [RouterLink, SignatureStripe],
  templateUrl: './topbar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class Topbar {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  protected readonly queryMemory = inject(QueryMemory);

  protected readonly environmentLabel = inject(APP_CONFIG).environmentLabel;
  protected readonly user = inject(SessionStore).user;
  protected readonly userInitials = computed(() => initials(this.user()?.name ?? ''));
  protected readonly crumbs = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.currentCrumbs()),
    ),
    { initialValue: this.currentCrumbs() },
  );

  protected logout(): void {
    this.auth.logout().subscribe();
  }

  private currentCrumbs(): Breadcrumb[] {
    return buildBreadcrumbs(this.router.routerState.snapshot.root);
  }
}

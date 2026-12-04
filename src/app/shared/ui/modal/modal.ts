import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterEveryRender,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { lockPageScroll } from '../../util/scroll-lock';

export type ModalSize = 'md' | 'lg';

const SIZES: Record<ModalSize, string> = { md: 'max-w-[520px]', lg: 'max-w-[760px]' };

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

let nextId = 0;

/**
 * Modal accesible. El consumidor lo monta con `@if` y lo quita al recibir `closed`.
 * - Enfoca `[data-autofocus]` o el primer campo; Tab y Shift+Tab no salen del diálogo.
 * - Solo se cierra con sus botones: la X (oculta con `dismissible = false`) y los del pie.
 *   Esc y el clic en el fondo no cierran, para no perder lo capturado (FE-14).
 * - Al destruirse devuelve el foco a quien lo abrió.
 * El pie se proyecta con el atributo `modalFooter`.
 */
@Component({
  selector: 'app-modal',
  templateUrl: './modal.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Modal {
  private readonly document = inject(DOCUMENT);
  private readonly dialog = viewChild.required<ElementRef<HTMLElement>>('dialog');
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');
  private readonly opener = this.document.activeElement as HTMLElement | null;

  readonly title = input.required<string>();
  readonly eyebrow = input<string>();
  readonly subtitle = input<string>();
  readonly size = input<ModalSize>('md');
  /** `alertdialog` para confirmaciones que interrumpen. */
  readonly role = input<'dialog' | 'alertdialog'>('dialog');
  readonly dismissible = input(true);
  readonly closed = output<void>();

  /** Hay contenido oculto bajo el pie: se marca con una sombra. */
  protected readonly moreBelow = signal(false);
  protected readonly titleId = `app-modal-title-${++nextId}`;
  protected readonly sizeClass = computed(() => SIZES[this.size()]);

  constructor() {
    const unlockScroll = lockPageScroll(this.document);
    afterNextRender(() => this.focusInitial());
    afterEveryRender(() => this.measure());
    inject(DestroyRef).onDestroy(() => {
      unlockScroll();
      this.opener?.focus?.();
    });
  }

  protected measure(): void {
    const { scrollHeight, clientHeight, scrollTop } = this.body().nativeElement;
    this.moreBelow.set(scrollHeight - clientHeight - scrollTop > 1);
  }

  protected requestClose(): void {
    if (this.dismissible()) this.closed.emit();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Tab') this.trapTab(event);
  }

  private focusInitial(): void {
    const dialog = this.dialog().nativeElement;
    const target =
      dialog.querySelector<HTMLElement>('[data-autofocus]') ??
      this.focusables(dialog.querySelector<HTMLElement>('[data-modal-body]')!)[0] ??
      this.focusables(dialog)[0] ??
      dialog;
    target.focus();
  }

  private trapTab(event: KeyboardEvent): void {
    const dialog = this.dialog().nativeElement;
    const focusables = this.focusables(dialog);
    if (focusables.length === 0) {
      event.preventDefault();
      dialog.focus();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = this.document.activeElement;
    if (event.shiftKey && (active === first || active === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  private focusables(root: HTMLElement): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
  }
}

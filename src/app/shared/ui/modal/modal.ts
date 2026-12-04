import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';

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
/** Modales abiertos; el scroll del `body` se libera al cerrar el último. */
let openModals = 0;
let bodyOverflow = '';

/**
 * Modal accesible. El consumidor lo monta con `@if` y lo quita al recibir `closed`.
 * - Enfoca `[data-autofocus]` o el primer campo; Tab y Shift+Tab no salen del diálogo.
 * - Esc, la X y un clic en el fondo emiten `closed` (salvo con `dismissible = false`).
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
  private readonly opener = this.document.activeElement as HTMLElement | null;
  private pressStartedOnBackdrop = false;

  readonly title = input.required<string>();
  readonly eyebrow = input<string>();
  readonly subtitle = input<string>();
  readonly size = input<ModalSize>('md');
  /** `alertdialog` para confirmaciones que interrumpen. */
  readonly role = input<'dialog' | 'alertdialog'>('dialog');
  readonly dismissible = input(true);
  readonly closed = output<void>();

  protected readonly titleId = `app-modal-title-${++nextId}`;
  protected readonly sizeClass = computed(() => SIZES[this.size()]);

  constructor() {
    this.lockScroll();
    afterNextRender(() => this.focusInitial());
    inject(DestroyRef).onDestroy(() => {
      this.unlockScroll();
      this.opener?.focus?.();
    });
  }

  protected requestClose(): void {
    if (this.dismissible()) this.closed.emit();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      // Solo el modal de arriba (el que tiene el foco) atiende Esc.
      event.stopPropagation();
      this.requestClose();
    } else if (event.key === 'Tab') {
      this.trapTab(event);
    }
  }

  protected onBackdropMousedown(event: MouseEvent): void {
    this.pressStartedOnBackdrop = event.target === event.currentTarget;
  }

  protected onBackdropClick(event: MouseEvent): void {
    // Arrastrar desde un campo hasta el fondo no debe cerrar el modal.
    if (this.pressStartedOnBackdrop && event.target === event.currentTarget) this.requestClose();
    this.pressStartedOnBackdrop = false;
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

  private lockScroll(): void {
    if (openModals++ === 0) {
      bodyOverflow = this.document.body.style.overflow;
      this.document.body.style.overflow = 'hidden';
    }
  }

  private unlockScroll(): void {
    if (--openModals === 0) this.document.body.style.overflow = bodyOverflow;
  }
}

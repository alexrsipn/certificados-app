import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'md' | 'sm';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-[7px] border font-semibold whitespace-nowrap transition-[background-color,border-color,translate] duration-150 hover:not-disabled:-translate-y-px motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-45';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'border-transparent bg-accent text-white shadow-[0_4px_12px_rgba(0,0,0,0.12)] hover:not-disabled:bg-black',
  secondary: 'border-line bg-white text-ink hover:not-disabled:border-muted/50',
  danger: 'border-transparent bg-danger text-white hover:not-disabled:bg-danger/90',
  ghost: 'border-transparent bg-transparent text-ink hover:not-disabled:bg-accent-soft',
};

const SIZES: Record<ButtonSize, string> = {
  md: 'min-h-10 px-4 py-2.5 text-data',
  sm: 'min-h-8 px-2.5 py-1.5 text-meta',
};

/**
 * Estilo de botón sobre el elemento nativo: `<button appButton variant="secondary">`.
 * `type`, `disabled` y `routerLink` siguen siendo del consumidor; `loading` solo muestra el
 * spinner y `aria-busy` (deshabilita con `[disabled]` mientras dure la acción).
 */
@Component({
  selector: 'button[appButton], a[appButton]',
  templateUrl: './button.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.aria-busy]': 'loading() || null',
  },
})
export class Button {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly loading = input(false);

  protected readonly classes = computed(
    () => `${BASE} ${VARIANTS[this.variant()]} ${SIZES[this.size()]}`,
  );
}

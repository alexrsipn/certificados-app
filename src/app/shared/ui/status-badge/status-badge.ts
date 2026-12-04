import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Tono de la insignia. Cada feature traduce sus estados a un tono (`status-tones.ts`), así
 * `shared` no conoce los estados de negocio.
 */
export type BadgeTone = 'neutral' | 'muted' | 'warning' | 'danger' | 'outline' | 'strong';

const BASE =
  'inline-flex min-h-[23px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] leading-none font-semibold whitespace-nowrap';

const TONES: Record<BadgeTone, { badge: string; dot: string }> = {
  neutral: { badge: 'border-transparent bg-accent-soft text-ink', dot: 'bg-ink' },
  muted: { badge: 'border-transparent bg-accent-soft/50 text-ink/70', dot: 'bg-muted/60' },
  warning: { badge: 'border-transparent bg-ochre/15 text-ochre-ink', dot: 'bg-ochre' },
  danger: { badge: 'border-transparent bg-danger/10 text-danger', dot: 'bg-danger' },
  outline: { badge: 'border-line bg-white text-ink', dot: 'border border-ink bg-transparent' },
  strong: { badge: 'border-transparent bg-accent text-white', dot: 'bg-ochre' },
};

/** Píldora de estado o rol: `<app-status-badge [tone]="tones[estado]">{{ estado }}</app-status-badge>`. */
@Component({
  selector: 'app-status-badge',
  templateUrl: './status-badge.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'badgeClass()',
    '[attr.data-tone]': 'tone()',
  },
})
export class StatusBadge {
  readonly tone = input<BadgeTone>('neutral');

  protected readonly badgeClass = computed(() => `${BASE} ${TONES[this.tone()].badge}`);
  protected readonly dotClass = computed(
    () => `size-1.5 shrink-0 rounded-full ${TONES[this.tone()].dot}`,
  );
}

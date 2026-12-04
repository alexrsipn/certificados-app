import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Tono de la insignia. Cada feature traduce sus estados a un tono (`status-tones.ts`), así
 * `shared` no conoce los estados de negocio.
 */
export type BadgeTone = 'neutral' | 'active' | 'reserved' | 'used' | 'muted' | 'danger' | 'strong';

const BASE =
  'inline-flex min-h-[23px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-tag whitespace-nowrap';

const SOFT = 'border-transparent bg-accent-soft text-brand-ink';

/** El texto lleva el significado en `brand-ink`; el color vive solo en el punto (plan §11.3 #6). */
const TONES: Record<BadgeTone, { badge: string; dot: string }> = {
  neutral: { badge: SOFT, dot: 'bg-brand-ink' },
  active: { badge: SOFT, dot: 'bg-brand-turquoise' },
  reserved: { badge: SOFT, dot: 'bg-brand-orange' },
  used: { badge: SOFT, dot: 'bg-brand-magenta' },
  muted: { badge: SOFT, dot: 'bg-brand-gray' },
  danger: { badge: SOFT, dot: 'bg-danger' },
  strong: { badge: 'border-transparent bg-accent text-white', dot: 'bg-white' },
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
    () => `size-2 shrink-0 rounded-full ${TONES[this.tone()].dot}`,
  );
}

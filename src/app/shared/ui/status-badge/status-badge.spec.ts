import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BadgeTone, StatusBadge } from './status-badge';

@Component({
  imports: [StatusBadge],
  template: `<app-status-badge [tone]="tone()">Robo / Extravío</app-status-badge>`,
})
class Host {
  readonly tone = signal<BadgeTone>('danger');
}

describe('StatusBadge', () => {
  it('shows the projected text with the tone', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const badge = (fixture.nativeElement as HTMLElement).querySelector('app-status-badge')!;

    expect(badge.textContent?.trim()).toBe('Robo / Extravío');
    expect(badge.getAttribute('data-tone')).toBe('danger');
    expect(badge.classList).toContain('text-brand-ink');
    expect(badge.querySelector('span')!.classList).toContain('bg-danger');

    fixture.componentInstance.tone.set('reserved');
    await fixture.whenStable();

    expect(badge.getAttribute('data-tone')).toBe('reserved');
    expect(badge.querySelector('span')!.classList).toContain('bg-brand-orange');
  });
});

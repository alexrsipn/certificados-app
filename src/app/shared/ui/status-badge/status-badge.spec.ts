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
    expect(badge.classList).toContain('text-danger');

    fixture.componentInstance.tone.set('warning');
    await fixture.whenStable();

    expect(badge.getAttribute('data-tone')).toBe('warning');
    expect(badge.classList).toContain('text-ochre-ink');
  });
});

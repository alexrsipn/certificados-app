import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MxnPipe } from '../../pipes/mxn.pipe';
import { MetricCard } from './metric-card';

@Component({
  imports: [MetricCard, MxnPipe],
  template: `
    <app-metric-card label="Monto total" [value]="500000 | mxn: 0" note="Autorizado" />
    <app-metric-card label="Folios disponibles" [value]="120" />
  `,
})
class Host {}

describe('MetricCard', () => {
  it('renders label, value and optional note', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const [amount, folios] = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('app-metric-card'),
      (card) => Array.from(card.querySelectorAll('p'), (p) => p.textContent?.trim()),
    );

    expect(amount).toEqual(['Monto total', '$500,000', 'Autorizado']);
    expect(folios).toEqual(['Folios disponibles', '120']);
  });
});

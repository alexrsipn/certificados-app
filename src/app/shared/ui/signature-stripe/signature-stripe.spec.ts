import { TestBed } from '@angular/core/testing';
import { SignatureStripe } from './signature-stripe';

describe('SignatureStripe', () => {
  it('draws four brand segments, hidden from assistive technology', async () => {
    const fixture = TestBed.createComponent(SignatureStripe);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const colors = ['yellow', 'orange', 'magenta', 'turquoise'];

    expect(host.getAttribute('aria-hidden')).toBe('true');
    expect(host.children.length).toBe(colors.length);
    colors.forEach((color, index) => {
      expect(host.children[index].classList).toContain(`bg-brand-${color}`);
    });
  });
});

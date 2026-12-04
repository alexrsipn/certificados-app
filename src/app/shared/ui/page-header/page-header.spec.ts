import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PageHeader } from './page-header';

@Component({
  imports: [PageHeader],
  template: `
    <app-page-header
      eyebrow="Gestión Certificados"
      title="Consultar certificados"
      subtitle="Busca y administra los certificados."
    >
      <button type="button">+ Generar certificado</button>
    </app-page-header>
  `,
})
class Host {}

describe('PageHeader', () => {
  it('renders the heading, texts and actions', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h1')?.textContent?.trim()).toBe('Consultar certificados');
    expect(element.textContent).toContain('Gestión Certificados');
    expect(element.textContent).toContain('Busca y administra los certificados.');
    expect(element.querySelector('button')?.textContent).toBe('+ Generar certificado');
  });
});

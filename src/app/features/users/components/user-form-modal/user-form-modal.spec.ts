import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { SessionStore } from '../../../../core/auth/session.store';
import { ADMIN_USER } from '../../../../core/auth/testing';
import { LocalUsersRepository } from '../../data/local/local-users.repository';
import { ManagedUser } from '../../data/user.model';
import { UsersRepository } from '../../data/users.repository';
import { UserFormModal } from './user-form-modal';

registerLocaleData(localeEsMx);

async function render(id?: string, sessionId?: string) {
  const repository = TestBed.configureTestingModule({
    providers: [
      { provide: LOCALE_ID, useValue: 'es-MX' },
      { provide: UsersRepository, useClass: LocalUsersRepository },
    ],
  }).inject(UsersRepository);
  if (sessionId) TestBed.inject(SessionStore).set({ ...ADMIN_USER, id: sessionId });
  const fixture = TestBed.createComponent(UserFormModal);
  if (id) fixture.componentRef.setInput('user', await firstValueFrom(repository.getById(id)));
  const saved: ManagedUser[] = [];
  fixture.componentInstance.saved.subscribe((user) => saved.push(user));
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const field = (name: string) => element.querySelector<HTMLInputElement>(`#user-${name}`)!;
  const type = (name: string, value: string) => {
    field(name).value = value;
    field(name).dispatchEvent(new Event('input'));
    field(name).dispatchEvent(new Event('blur'));
  };
  const role = (value: string) =>
    Array.from(element.querySelectorAll('fieldset label'))
      .find((label) => label.textContent?.trim() === value)!
      .querySelector('input')!;
  const submit = () => element.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const stable = () => fixture.whenStable();
  return { element, field, type, role, submit, stable, saved };
}

describe('UserFormModal (P06, P07)', () => {
  it('creates an Activo user and normalizes the email (T-USR-01)', async () => {
    const { type, role, submit, stable, saved } = await render();
    expect(submit().disabled).toBe(true);

    type('name', 'Persona Nueva');
    type('email', 'Persona.Nueva@Example.com');
    role('USUARIO').click();
    await stable();
    submit().click();
    await stable();

    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ email: 'persona.nueva@example.com', status: 'Activo' });
  });

  it('keeps the modal with the server error on a duplicate email (T-USR-02)', async () => {
    const { element, type, role, submit, stable, saved } = await render();
    type('name', 'Otra');
    type('email', 'ANA.LOPEZ@example.com');
    role('ADMIN').click();
    await stable();
    submit().click();
    await stable();

    expect(element.querySelector('#user-email-error')?.textContent).toContain(
      'Ya existe un usuario registrado con ese correo.',
    );
    expect(element.querySelector('#user-email')!.getAttribute('aria-invalid')).toBe('true');
    expect(saved).toEqual([]);

    type('email', 'libre@example.com');
    await stable();
    expect(element.querySelector('#user-email-error')).toBeNull();
  });

  it('rejects an empty name and an invalid email (T-USR-03)', async () => {
    const { element, type, submit, stable } = await render();
    type('name', '   ');
    type('email', 'no-es-correo');
    await stable();

    expect(element.textContent).toContain('Escribe el nombre del usuario.');
    expect(element.textContent).toContain('Escribe un correo válido.');
    expect(submit().disabled).toBe(true);
  });

  it('edits with a read-only email and shows the audit data (T-USR-06, T-USR-08)', async () => {
    const { element, field, type, submit, stable, saved } = await render('USR-004');

    expect(field('email').disabled).toBe(true);
    expect(element.querySelector('[data-audit]')?.textContent?.replace(/\s+/g, ' ')).toContain(
      'Alta: 15/09/2026 · Última modificación: 03/11/2026 por Ángel Reyes Soto',
    );

    type('name', 'Daniela S.');
    await stable();
    submit().click();
    await stable();

    expect(saved[0]).toMatchObject({ name: 'Daniela S.', email: 'daniela.sanchez@example.com' });
  });

  it('does not save an edit without changes', async () => {
    const { element, submit } = await render('USR-004');

    expect(submit().disabled).toBe(true);
    expect(element.textContent).toContain('Sin cambios por guardar.');
  });

  it('asks for the own email before changing the own role', async () => {
    const { element, role, submit, stable, saved } = await render('USR-001', 'USR-001');
    role('USUARIO').click();
    await stable();
    submit().click();
    await stable();

    const confirm = () => element.querySelector<HTMLButtonElement>('[data-confirm]')!;
    const input = element.querySelector<HTMLInputElement>('[data-confirm-step] input')!;
    expect(saved).toEqual([]);
    expect(confirm().disabled).toBe(true);

    input.value = 'otro@example.com';
    input.dispatchEvent(new Event('input'));
    await stable();
    expect(confirm().disabled).toBe(true);

    input.value = ' Ana.Lopez@example.com ';
    input.dispatchEvent(new Event('input'));
    await stable();
    confirm().click();
    await stable();

    expect(saved[0]).toMatchObject({ role: 'USUARIO' });
  });
});

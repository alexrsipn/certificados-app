import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HasPermissionDirective } from './has-permission.directive';
import { PERMISSIONS, Permission } from './permissions';
import { SessionStore } from './session.store';
import { ADMIN_USER, BASIC_USER } from './testing';

@Component({
  imports: [HasPermissionDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button *hasPermission="required(); else denied" id="action">Generar folios</button>
    <ng-template #denied><span id="denied">Sin acceso</span></ng-template>
  `,
})
class HostComponent {
  readonly required = signal<Permission | readonly Permission[]>(PERMISSIONS.foliosGenerar);
}

describe('HasPermissionDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let session: SessionStore;

  async function render(): Promise<HTMLElement> {
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(() => {
    session = TestBed.inject(SessionStore);
    fixture = TestBed.createComponent(HostComponent);
  });

  it('renders the content when the session has the permission', async () => {
    session.set(ADMIN_USER);

    const element = await render();

    expect(element.querySelector('#action')).not.toBeNull();
    expect(element.querySelector('#denied')).toBeNull();
  });

  it('renders the else template when the permission is missing', async () => {
    session.set(BASIC_USER);

    const element = await render();

    expect(element.querySelector('#action')).toBeNull();
    expect(element.querySelector('#denied')).not.toBeNull();
  });

  it('accepts a list and shows the content if any permission matches', async () => {
    session.set(BASIC_USER);
    fixture.componentInstance.required.set([PERMISSIONS.foliosGenerar, PERMISSIONS.foliosExportar]);

    const element = await render();

    expect(element.querySelector('#action')).not.toBeNull();
  });

  it('reacts to session changes', async () => {
    session.set(ADMIN_USER);
    expect((await render()).querySelector('#action')).not.toBeNull();

    session.clear();
    expect((await render()).querySelector('#action')).toBeNull();

    session.set(ADMIN_USER);
    expect((await render()).querySelectorAll('#action').length).toBe(1);
  });
});

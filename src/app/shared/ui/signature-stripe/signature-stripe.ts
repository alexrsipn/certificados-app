import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Franja de firma de 3 px (plan §11.3 #2): solo en el topbar y en el panel de marca del login. */
@Component({
  selector: 'app-signature-stripe',
  templateUrl: './signature-stripe.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex h-[3px]', 'aria-hidden': 'true' },
})
export class SignatureStripe {}

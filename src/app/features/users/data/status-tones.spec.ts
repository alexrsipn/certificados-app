import { ROLES } from '../../../core/auth/permissions';
import { ROLE_TONE, USER_STATUS_TONE } from './status-tones';
import { USER_STATUSES } from './user.model';

describe('user status tones', () => {
  it('has a tone for every user status and role', () => {
    expect(Object.keys(USER_STATUS_TONE).sort()).toEqual([...USER_STATUSES].sort());
    expect(Object.keys(ROLE_TONE).sort()).toEqual([...ROLES].sort());
  });
});

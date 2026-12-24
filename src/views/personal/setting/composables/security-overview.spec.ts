import { describe, expect, it, vi } from 'vitest';

import { listPasskeys } from '@/api/passkeys';
import { listVerificationCredentials, recoveryCodeStatus, verificationCapabilities } from '@/api/verification-credentials';
import {
  createSecurityOverviewContext,
  securityChecklist,
  securityCompletionPercent,
  type SecurityChecklistInput,
} from './security-overview';

vi.mock('@sparkzxl/ui-components', () => ({ httpClient: {} }));
vi.mock('@/api/passkeys', () => ({ listPasskeys: vi.fn() }));
vi.mock('@/api/verification-credentials', () => ({
  listVerificationCredentials: vi.fn(),
  recoveryCodeStatus: vi.fn(),
  verificationCapabilities: vi.fn(),
}));

const passkey = (id: number, status: string) => ({
  id,
  deviceName: `Passkey-${id}`,
  rpId: 'localhost',
  status,
  backupEligible: true,
  backupState: true,
  cloneWarning: false,
  aaguid: '00000000-0000-0000-0000-000000000000',
  attestationType: 'NONE',
  attestationFormat: null,
  transports: 'internal',
  cloneWarningAt: null,
});

function input(overrides: Partial<SecurityChecklistInput> = {}): SecurityChecklistInput {
  return {
    passkeyCount: 0,
    totpBound: false,
    smsBound: false,
    recoveryCodeCount: 0,
    ...overrides,
  };
}

describe('account security checklist', () => {
  it('keeps a stable order and reports nothing configured for a fresh account', () => {
    const items = securityChecklist(input());

    expect(items.map((item) => item.key)).toEqual(['passkey', 'totp', 'sms', 'recovery']);
    expect(items.every((item) => !item.done)).toBe(true);
    expect(securityCompletionPercent(items)).toBe(0);
  });

  it('counts bound passkey, totp, sms and recovery codes as configured', () => {
    const items = securityChecklist(input({ passkeyCount: 2, totpBound: true, smsBound: true, recoveryCodeCount: 8 }));

    expect(items.every((item) => item.done)).toBe(true);
    expect(securityCompletionPercent(items)).toBe(100);
  });

  it('derives partial completion from the server-side binding state', () => {
    const items = securityChecklist(input({ totpBound: true, recoveryCodeCount: 4 }));

    expect(items.filter((item) => item.done).map((item) => item.key)).toEqual(['totp', 'recovery']);
    expect(securityCompletionPercent(items)).toBe(50);
  });

  it('returns zero for an empty checklist instead of dividing by zero', () => {
    expect(securityCompletionPercent([])).toBe(0);
  });

  it('only offers methods the server declared applicable', () => {
    const items = securityChecklist(input({ applicableMethods: ['TOTP', 'RECOVERY_CODE'] }));

    expect(items.map((item) => item.key)).toEqual(['totp', 'recovery']);
  });

  it('keeps every method when no capability list is provided', () => {
    const items = securityChecklist(input());

    expect(items.map((item) => item.key)).toEqual(['passkey', 'totp', 'sms', 'recovery']);
  });

  it('renders no recommendation when the server declares nothing applicable', () => {
    const items = securityChecklist(input({ applicableMethods: [] }));

    expect(items).toEqual([]);
    expect(securityCompletionPercent(items)).toBe(0);
  });
});

describe('account security overview state', () => {
  it('separates manageable passkeys from credentials that count as bound', async () => {
    vi.mocked(listPasskeys).mockResolvedValue([passkey(7, 'REVOKED'), passkey(8, 'ACTIVE'), passkey(9, 'DISABLED')]);
    vi.mocked(listVerificationCredentials).mockResolvedValue([]);
    vi.mocked(recoveryCodeStatus).mockResolvedValue({ activeCount: 0 });
    vi.mocked(verificationCapabilities).mockResolvedValue({ methods: ['WEBAUTHN'] });

    const context = createSecurityOverviewContext();
    await context.reload();

    expect(context.state.passkeys.map((item) => item.id)).toEqual([8]);
    expect(context.state.manageablePasskeys.map((item) => item.id)).toEqual([8, 9]);
  });
});

import { describe, expect, it, vi } from 'vitest';

import { normalizeVerificationMethods, verificationProofKind } from './oauth-interaction';

vi.mock('@sparkzxl/ui-components', () => ({ httpClient: {} }));

describe('verification method contract helpers', () => {
  it('normalizes, de-duplicates and orders the allowed methods', () => {
    expect(normalizeVerificationMethods(['sms_otp', 'TOTP', 'totp', 'RECOVERY_CODE'])).toEqual(['TOTP', 'SMS_OTP', 'RECOVERY_CODE']);
  });

  it('keeps unknown methods but places them after known ones', () => {
    expect(normalizeVerificationMethods(['com.company.remote_biometric', 'TOTP'])).toEqual(['TOTP', 'COM.COMPANY.REMOTE_BIOMETRIC']);
  });

  it('falls back to the server-selected method when the allowed set is empty', () => {
    expect(normalizeVerificationMethods([], 'sms_otp')).toEqual(['SMS_OTP']);
    expect(normalizeVerificationMethods(undefined, 'TOTP')).toEqual(['TOTP']);
    expect(normalizeVerificationMethods(['', '   '], undefined)).toEqual([]);
    expect(normalizeVerificationMethods('TOTP' as unknown, undefined)).toEqual([]);
  });

  it('maps recovery codes to their own proof kind', () => {
    expect(verificationProofKind('RECOVERY_CODE')).toBe('recovery_code');
    expect(verificationProofKind('recovery_code')).toBe('recovery_code');
    expect(verificationProofKind('TOTP')).toBe('otp');
    expect(verificationProofKind('SMS_OTP')).toBe('otp');
  });
});

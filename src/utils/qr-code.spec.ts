import { describe, expect, it } from 'vitest';

import { isOtpAuthUri } from './qr-code';

const OTP_AUTH_URI = 'otpauth://totp/AuthCloud:alice?secret=JBSWY3DPEHPK3PXP&issuer=AuthCloud';

describe('otpauth URI validation', () => {
  it('recognizes only supported otpauth uri formats', () => {
    expect(isOtpAuthUri(OTP_AUTH_URI)).toBe(true);
    expect(isOtpAuthUri('otpauth://hotp/AuthCloud:alice?secret=JBSWY3DPEHPK3PXP')).toBe(true);
    expect(isOtpAuthUri('https://example.test/qr')).toBe(false);
    expect(isOtpAuthUri('')).toBe(false);
    expect(isOtpAuthUri(undefined)).toBe(false);
  });
});

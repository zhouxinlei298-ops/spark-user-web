import { describe, expect, it } from 'vitest';
import route from './tenant-settings';

describe('tenant settings routes', () => {
  it('keeps the read-only preview page token aligned with the backend schema', () => {
    const preview = route.children?.find((item) => item.name === 'TenantSettingsAppearancePreview');

    expect(preview?.path).toBe('appearance/preview/:page(login|consent|mfa|register|forgotPassword)');
    expect(preview?.meta?.requiresAuth).toBe(true);
    expect(preview?.meta?.roles).toEqual(['admin']);
  });
});

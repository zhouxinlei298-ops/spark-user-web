import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { isMasterTenant, resolveAppearanceTenant } from './tenant-auth.config';

describe('public-page appearance tenant', () => {
  it('uses route tenant first and supports explicit error-page fallback', () => {
    expect(resolveAppearanceTenant('customer', 'master')).toBe('customer');
    expect(isMasterTenant(resolveAppearanceTenant(undefined, 'master'))).toBe(true);
  });
  it.each([undefined, '', ['master'], '../master', 'master ', '<master>'])('rejects invalid fallback %s', (tenant) => {
    expect(resolveAppearanceTenant(undefined, tenant)).toBe('');
  });
  it('wires normalized error-page tenant explicitly rather than reading arbitrary query in the stage', () => {
    const errorPage = readFileSync(new URL('../views/oauth/error/index.vue', import.meta.url), 'utf8');
    const signedOutPage = readFileSync(new URL('../views/signed-out/index.vue', import.meta.url), 'utf8');
    const stage = readFileSync(new URL('../components/oauth-stage/index.vue', import.meta.url), 'utf8');
    expect(errorPage).toContain('<OauthStage :appearance-tenant="tenant">');
    expect(signedOutPage).toContain('<OauthStage :appearance-tenant="appearanceTenant">');
    expect(signedOutPage).toContain('const appearanceTenant = computed');
    expect(stage).toContain('resolveAppearanceTenant(route.params.tenant, props.appearanceTenant)');
    expect(stage).not.toContain('route.query.tenant');
  });
});

import type { AuthPageAppearance } from '@/api/public-auth';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_AUTH_PAGE_APPEARANCE, buildAuthPageStyle, resolveAuthPageAppearance } from './auth-page-appearance';

function appearance(overrides: Partial<AuthPageAppearance>): AuthPageAppearance {
  return {
    version: 3,
    schemaVersion: '2026-09',
    resolvedPage: 'LOGIN',
    tokens: {},
    layout: { variant: '', background: { kind: '', preset: '' } },
    slots: {},
    ...overrides,
  };
}

describe('auth page appearance', () => {
  it('keeps the auth top bar decoupled from the shell token and defaults to the footer-consistent style', () => {
    const withoutTopBarColor = resolveAuthPageAppearance(appearance({}));
    expect(withoutTopBarColor.topBarColor).toBeUndefined();
    expect(buildAuthPageStyle(withoutTopBarColor)['--oauth-topbar-bg']).toBeUndefined();
    expect(Object.keys(buildAuthPageStyle(withoutTopBarColor)).some((key) => key.startsWith('--sp-shell-topbar'))).toBe(false);
  });

  it('applies a configured top bar color with contrast-aware ink', () => {
    const lightBar = buildAuthPageStyle(
      resolveAuthPageAppearance(appearance({ tokens: { primaryColor: '#1d4ed8', topBarColor: '#FFFFFF' } })),
    );
    expect(lightBar['--oauth-topbar-bg']).toBe('#ffffff');
    expect(lightBar['--oauth-topbar-text']).toBe('rgb(29, 33, 41)');

    const darkBar = buildAuthPageStyle(
      resolveAuthPageAppearance(appearance({ tokens: { primaryColor: '#1d4ed8', topBarColor: '#1D2433' } })),
    );
    expect(darkBar['--oauth-topbar-bg']).toBe('#1d2433');
    expect(darkBar['--oauth-topbar-text']).toBe('rgb(255, 255, 255)');
  });

  it('ignores an invalid top bar color', () => {
    const invalid = resolveAuthPageAppearance(appearance({ tokens: { primaryColor: '#1d4ed8', topBarColor: 'red' } }));
    expect(invalid.topBarColor).toBeUndefined();
  });

  it('accepts only the registered projection fields', () => {
    const result = resolveAuthPageAppearance(
      appearance({
        tokens: { primaryColor: '#1D4ED8' },
        layout: { variant: 'SPLIT', background: { kind: 'PRESET', preset: 'GRAPHITE' } },
        slots: {
          header: [
            {
              component: 'BRAND_HEADER',
              variant: 'TITLE_DESCRIPTION',
              props: { displayName: 'Data Gateway', title: 'Data Gateway 登录', description: '使用统一身份继续' },
            },
          ],
        },
      }),
    );

    expect(result).toMatchObject({
      displayName: 'Data Gateway',
      title: 'Data Gateway 登录',
      primaryColor: '#1d4ed8',
      layout: 'SPLIT',
      background: 'GRAPHITE',
    });
  });

  it('resolves the browser language and only accepts same-origin asset projections', () => {
    vi.stubGlobal('navigator', { language: 'en-US' });
    const result = resolveAuthPageAppearance(
      appearance({
        content: { 'en-US': { 'login.title': 'Sign in to Data Gateway' } },
        layout: {
          variant: 'SHOWCASE',
          background: {
            kind: 'ASSET',
            preset: 'CALM_BLUE',
            assetUrl: '/public/auth-assets/8',
            darkAssetUrl: 'https://evil.example/dark.png',
          },
        },
        slots: {
          header: [
            {
              component: 'BRAND_HEADER',
              variant: 'LOGO_TITLE',
              props: {
                displayName: 'Data Gateway',
                logoAssetUrl: '/public/auth-assets/7',
                url: 'https://evil.example',
              },
            },
          ],
        },
      }),
    );

    expect(result.title).toBe('Sign in to Data Gateway');
    expect(result.layout).toBe('SHOWCASE');
    expect(result.backgroundAssetUrl).toBe('/public/auth-assets/8');
    // 非同源暗色资产被丢弃,回落亮色资产
    expect(result.darkBackgroundAssetUrl).toBeUndefined();
    expect(result.slots.header?.[0].props).toEqual({
      displayName: 'Data Gateway',
      logoAssetUrl: '/public/auth-assets/7',
    });
  });

  it('resolves a same-origin dark background asset alongside the light one', () => {
    const result = resolveAuthPageAppearance(
      appearance({
        layout: {
          variant: 'PORTAL_FORM',
          background: {
            kind: 'ASSET',
            preset: 'CALM_BLUE',
            assetUrl: '/public/auth-assets/8',
            darkAssetUrl: '/public/auth-assets/9',
          },
        },
      }),
    );

    expect(result.backgroundAssetUrl).toBe('/public/auth-assets/8');
    expect(result.darkBackgroundAssetUrl).toBe('/public/auth-assets/9');
  });

  it('falls back to platform defaults for malformed public data', () => {
    const result = resolveAuthPageAppearance(
      appearance({
        tokens: { primaryColor: ['javascript', 'alert(1)'].join(':') },
        layout: { variant: 'EXTERNAL_PAGE', background: { kind: 'ASSET', preset: 'CUSTOM' } },
        slots: {
          header: [{ component: 'RAW_HTML', variant: 'ANY', props: { displayName: '<script />' } }],
          renderer: [],
        },
      }),
    );

    expect(result).toEqual(DEFAULT_AUTH_PAGE_APPEARANCE);
  });

  it('accepts the portal layout and background presets', () => {
    const result = resolveAuthPageAppearance(
      appearance({ layout: { variant: 'PORTAL_FORM', background: { kind: 'PRESET', preset: 'PORTAL_BLUE' } } }),
    );

    expect(result.layout).toBe('PORTAL_FORM');
    expect(result.background).toBe('PORTAL_BLUE');
  });

  it('uses the V2 portal card radius while other layouts keep the radius scale', () => {
    const portal = buildAuthPageStyle({ ...DEFAULT_AUTH_PAGE_APPEARANCE, layout: 'PORTAL_FORM', radius: 'LARGE' });
    const showcase = buildAuthPageStyle({ ...DEFAULT_AUTH_PAGE_APPEARANCE, layout: 'SHOWCASE', radius: 'LARGE' });
    const minimal = buildAuthPageStyle({ ...DEFAULT_AUTH_PAGE_APPEARANCE, layout: 'MINIMAL', radius: 'SMALL' });
    const centered = buildAuthPageStyle({ ...DEFAULT_AUTH_PAGE_APPEARANCE, layout: 'CENTERED' });

    expect(portal['--oauth-card-radius']).toBe('22px');
    expect(showcase['--oauth-card-radius']).toBe('20px');
    expect(minimal['--oauth-card-radius']).toBe('8px');
    expect(centered['--oauth-card-radius']).toBe('12px');
  });

  it('keeps unknown layout and background projections on the defaults', () => {
    const result = resolveAuthPageAppearance(
      appearance({ layout: { variant: 'PORTAL_SHELL', background: { kind: 'PRESET', preset: 'PORTAL_DARK' } } }),
    );

    expect(result.layout).toBe('CENTERED');
    expect(result.background).toBe('CALM_BLUE');
  });

  it('maps a validated color only to fixed CSS custom properties', () => {
    const style = buildAuthPageStyle({ ...DEFAULT_AUTH_PAGE_APPEARANCE, primaryColor: '#1d4ed8' });

    expect(Object.keys(style)).toEqual([
      '--oauth-primary',
      '--oauth-accent',
      '--oauth-surface-alpha',
      '--oauth-card-radius',
      '--oauth-stage-density',
      '--oauth-font-family',
      '--oauth-btn-gradient',
      '--oauth-btn-ink',
      '--oauth-btn-shadow',
      '--oauth-accent-link',
      '--oauth-identity-mark-bg',
    ]);
    expect(style['--oauth-primary']).toBe('#1d4ed8');
    expect(style['--oauth-btn-ink']).toBe('rgb(255, 255, 255)');
    expect(style['--oauth-btn-shadow']).toBe('0 10px 24px -6px rgba(29, 78, 216, 0.3)');
  });

  it('inverts the button ink for an over-light primary color', () => {
    const style = buildAuthPageStyle({ ...DEFAULT_AUTH_PAGE_APPEARANCE, primaryColor: '#facc15' });

    expect(style['--oauth-btn-ink']).toBe('rgb(29, 33, 41)');
    expect(style['--oauth-topbar-bg']).toBeUndefined();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });
});

import type { AuthPageAppearance } from '@/api/public-auth';

export type AuthPageLayout = 'CENTERED' | 'SPLIT' | 'MINIMAL' | 'COMPACT' | 'SHOWCASE' | 'PORTAL_FORM';
export type AuthPageBackgroundPreset = 'CALM_BLUE' | 'AURORA' | 'GRAPHITE' | 'SUNRISE' | 'MIDNIGHT' | 'PORTAL_BLUE';

export interface ResolvedAuthPageAppearance {
  displayName: string;
  title: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  surfaceAlpha: number;
  radius: 'SMALL' | 'MEDIUM' | 'LARGE';
  density: 'COMFORTABLE' | 'COMPACT';
  typography: 'SYSTEM' | 'MODERN';
  layout: AuthPageLayout;
  background: AuthPageBackgroundPreset;
  backgroundAssetUrl?: string;
  /** 暗色主题专用背景资产;未配置时暗色回落 backgroundAssetUrl。 */
  darkBackgroundAssetUrl?: string;
  /**
   * 顶部栏（PORTAL_FORM 布局）背景色；**可选**。
   * 未配置时顶部栏沿用与底栏一致的默认底色（`--oauth-topbar-bg`，浅色白 / 暗色 surface），
   * 与后台导航栏的 `--sp-shell-topbar-*` 完全解耦。
   */
  topBarColor?: string;
  slots: AuthPageAppearance['slots'];
}

const LAYOUTS = new Set<string>(['CENTERED', 'SPLIT', 'MINIMAL', 'COMPACT', 'SHOWCASE', 'PORTAL_FORM']);
const BACKGROUNDS = new Set<string>(['CALM_BLUE', 'AURORA', 'GRAPHITE', 'SUNRISE', 'MIDNIGHT', 'PORTAL_BLUE']);
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const SLOT_COMPONENTS: Record<string, Record<string, Set<string>>> = {
  header: { BRAND_HEADER: new Set(['TITLE_DESCRIPTION', 'LOGO_TITLE']) },
  aside: { BRAND_INTRO: new Set(['BULLETS', 'STATEMENT']) },
  preForm: { SECURITY_NOTICE: new Set(['STANDARD']) },
  postForm: {
    HELP_LINK: new Set(['TEXT', 'BUTTON']),
    TERMS_LINK: new Set(['TEXT']),
  },
  footer: { FOOTER_LINKS: new Set(['COMPACT', 'STACKED']) },
};
const SLOT_PROPS: Record<string, Set<string>> = {
  BRAND_HEADER: new Set(['displayName', 'title', 'description', 'logoAssetUrl']),
  BRAND_INTRO: new Set(['title', 'description']),
  SECURITY_NOTICE: new Set(['description']),
  HELP_LINK: new Set(['text', 'target']),
  TERMS_LINK: new Set(['text', 'target']),
  FOOTER_LINKS: new Set(['copyright']),
};

export const DEFAULT_AUTH_PAGE_APPEARANCE: ResolvedAuthPageAppearance = {
  displayName: 'Apollo Identity',
  title: '统一身份登录',
  description: '使用统一身份继续访问授权应用',
  primaryColor: '#2563eb',
  accentColor: '#0f766e',
  surfaceAlpha: 0.93,
  radius: 'MEDIUM',
  density: 'COMFORTABLE',
  typography: 'SYSTEM',
  layout: 'CENTERED',
  background: 'CALM_BLUE',
  slots: {},
};

function safeText(value: unknown, maxLength: number, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const result = value.trim();
  if (!result || result.length > maxLength || result.includes('<') || result.includes('>')) return fallback;
  for (let index = 0; index < result.length; index += 1) {
    if (result.charCodeAt(index) < 0x20) return fallback;
  }
  return result;
}

function safeColor(value: unknown, fallback = DEFAULT_AUTH_PAGE_APPEARANCE.primaryColor): string {
  return typeof value === 'string' && HEX_COLOR.test(value) ? value.toLowerCase() : fallback;
}
function safeNumber(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && value >= min && value <= max ? value : fallback;
}

function enumValue<T extends string>(value: unknown, allowed: Set<string>, fallback: T): T {
  return typeof value === 'string' && allowed.has(value) ? (value as T) : fallback;
}

function hexToRgb(value: string): [number, number, number] {
  return [Number.parseInt(value.slice(1, 3), 16), Number.parseInt(value.slice(3, 5), 16), Number.parseInt(value.slice(5, 7), 16)];
}

function mixWithWhite(value: string, ratio: number): string {
  const [red, green, blue] = hexToRgb(value);
  const mix = (channel: number) => Math.round(channel + (255 - channel) * ratio);
  return `rgb(${mix(red)}, ${mix(green)}, ${mix(blue)})`;
}

function sanitizeSlots(value: AuthPageAppearance['slots']): AuthPageAppearance['slots'] {
  const result: AuthPageAppearance['slots'] = {};
  Object.entries(SLOT_COMPONENTS).forEach(([slot, components]) => {
    const entries = Array.isArray(value?.[slot])
      ? value[slot]
          .filter((item) => {
            const variants = components[item?.component];
            return typeof item?.component === 'string' && typeof item?.variant === 'string' && variants?.has(item.variant);
          })
          .map((item) => {
            const allowedProps = SLOT_PROPS[item.component];
            const props: Record<string, unknown> = {};
            Object.entries(item.props || {}).forEach(([key, propValue]) => {
              if (!allowedProps?.has(key) || typeof propValue !== 'string') return;
              if (key === 'target' && !['help-center', 'terms', 'privacy'].includes(propValue)) return;
              if (key === 'logoAssetUrl' && !propValue.startsWith('/public/auth-assets/')) return;
              if (key !== 'logoAssetUrl' && (propValue.includes('<') || propValue.includes('>') || propValue.length > 160)) return;
              props[key] = propValue;
            });
            return { ...item, props };
          })
      : [];
    if (entries.length) result[slot] = entries;
  });
  return result;
}

export function resolveAuthPageAppearance(value?: AuthPageAppearance | null): ResolvedAuthPageAppearance {
  if (!value) return DEFAULT_AUTH_PAGE_APPEARANCE;

  const header = Array.isArray(value.slots?.header) ? value.slots.header.find((item) => item?.component === 'BRAND_HEADER') : undefined;
  const props = header?.props || {};
  const language = typeof navigator === 'undefined' || navigator.language.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US';
  const messages = value.content?.[language] || value.content?.['zh-CN'] || {};
  const headerTitle = safeText(props.title, 60, DEFAULT_AUTH_PAGE_APPEARANCE.title);
  const headerDescription = safeText(props.description, 160, DEFAULT_AUTH_PAGE_APPEARANCE.description);

  const result = {
    displayName: safeText(props.displayName, 80, DEFAULT_AUTH_PAGE_APPEARANCE.displayName),
    title: safeText(messages['login.title'], 60, headerTitle),
    description: safeText(messages['login.description'], 160, headerDescription),
    primaryColor: safeColor(value.tokens?.primaryColor),
    accentColor: safeColor(value.tokens?.accentColor, DEFAULT_AUTH_PAGE_APPEARANCE.accentColor),
    surfaceAlpha: safeNumber(value.tokens?.surfaceAlpha, 0.8, 1, DEFAULT_AUTH_PAGE_APPEARANCE.surfaceAlpha),
    radius: enumValue(value.tokens?.radius, new Set(['SMALL', 'MEDIUM', 'LARGE']), DEFAULT_AUTH_PAGE_APPEARANCE.radius),
    density: enumValue(value.tokens?.density, new Set(['COMFORTABLE', 'COMPACT']), DEFAULT_AUTH_PAGE_APPEARANCE.density),
    typography: enumValue(value.tokens?.typography, new Set(['SYSTEM', 'MODERN']), DEFAULT_AUTH_PAGE_APPEARANCE.typography),
    layout: enumValue(value.layout?.variant, LAYOUTS, DEFAULT_AUTH_PAGE_APPEARANCE.layout),
    background: enumValue(value.layout?.background?.preset, BACKGROUNDS, DEFAULT_AUTH_PAGE_APPEARANCE.background),
    slots: sanitizeSlots(value.slots),
  };
  const backgroundAssetUrl =
    typeof value.layout?.background?.assetUrl === 'string' && value.layout.background.assetUrl.startsWith('/public/auth-assets/')
      ? value.layout.background.assetUrl
      : undefined;
  const darkBackgroundAssetUrl =
    typeof value.layout?.background?.darkAssetUrl === 'string' && value.layout.background.darkAssetUrl.startsWith('/public/auth-assets/')
      ? value.layout.background.darkAssetUrl
      : undefined;
  // 未配置 / 非法值一律视为「不覆盖」，顶部栏回落到与底栏同色的默认值。
  const rawTopBarColor = value.tokens?.topBarColor;
  const topBarColor = typeof rawTopBarColor === 'string' && HEX_COLOR.test(rawTopBarColor) ? rawTopBarColor : undefined;
  return { ...result, topBarColor, backgroundAssetUrl, darkBackgroundAssetUrl };
}

export function buildAuthPageStyle(
  appearance: Pick<ResolvedAuthPageAppearance, 'primaryColor'> & Partial<ResolvedAuthPageAppearance>,
): Record<string, string> {
  const primaryColor = safeColor(appearance.primaryColor);
  const [red, green, blue] = hexToRgb(primaryColor);
  // 顶部栏（PORTAL_FORM）：只让租户配「底色」，文字/描边按底色亮度自动选白系或深色系，
  // 避免浅色底配白字看不清。写入的是页面作用域的 --oauth-topbar-*，与后台导航栏的
  // --sp-shell-topbar-* 完全解耦；未配置 topBarColor 时不写任何值，沿用与底栏同色的默认。
  const topBarStyle: Record<string, string> = {};
  if (appearance.topBarColor) {
    const topBarColor = safeColor(appearance.topBarColor);
    const [barR, barG, barB] = hexToRgb(topBarColor);
    const topBarIsLight = (0.299 * barR + 0.587 * barG + 0.114 * barB) / 255 > 0.6;
    const topBarInk = topBarIsLight ? '29, 33, 41' : '255, 255, 255';
    Object.assign(topBarStyle, {
      '--oauth-topbar-bg': topBarColor,
      '--oauth-topbar-text': `rgb(${topBarInk})`,
      '--oauth-topbar-text-secondary': `rgba(${topBarInk}, 0.72)`,
      '--oauth-topbar-text-tertiary': `rgba(${topBarInk}, 0.62)`,
      '--oauth-topbar-border': `rgba(${topBarInk}, 0.12)`,
      '--oauth-topbar-hover-bg': `rgba(${topBarInk}, 0.14)`,
      '--oauth-topbar-control-border': `rgba(${topBarInk}, 0.22)`,
    });
  }
  let cardRadius = '12px';
  if (appearance.radius === 'SMALL') cardRadius = '8px';
  if (appearance.radius === 'LARGE') cardRadius = '20px';
  if (appearance.layout === 'PORTAL_FORM') cardRadius = '22px';
  // 主按钮文字色：主色过浅时反色为深色 ink，避免浅主色底配白字不可读；
  // 判定阈值与 topBar 保持一致，深主色继续用白字。
  const primaryIsLight = (0.299 * red + 0.587 * green + 0.114 * blue) / 255 > 0.6;
  const btnInk = primaryIsLight ? 'rgb(29, 33, 41)' : 'rgb(255, 255, 255)';
  return {
    '--oauth-primary': primaryColor,
    '--oauth-accent': safeColor(appearance.accentColor, DEFAULT_AUTH_PAGE_APPEARANCE.accentColor),
    '--oauth-surface-alpha': String(appearance.surfaceAlpha ?? 0.93),
    '--oauth-card-radius': cardRadius,
    '--oauth-stage-density': appearance.density === 'COMPACT' ? '0.84' : '1',
    '--oauth-font-family': appearance.typography === 'MODERN' ? 'Inter, system-ui, sans-serif' : 'system-ui, sans-serif',
    '--oauth-btn-gradient': `linear-gradient(180deg, ${primaryColor}, ${mixWithWhite(primaryColor, 0.18)})`,
    '--oauth-btn-ink': btnInk,
    '--oauth-btn-shadow': `0 10px 24px -6px rgba(${red}, ${green}, ${blue}, 0.3)`,
    '--oauth-accent-link': primaryColor,
    '--oauth-identity-mark-bg': `rgba(${red}, ${green}, ${blue}, 0.14)`,
    ...topBarStyle,
  };
}

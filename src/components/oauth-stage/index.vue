<template>
  <main
    class="oauth-login"
    :class="[
      `layout-${appearance.layout.toLowerCase().replace('_', '-')}`,
      presetBackgroundClass,
      { 'has-portal-asset': hasPortalAsset, 'has-bg-asset': hasBgAsset },
    ]"
    :style="authPageStyle"
  >
    <div class="page-overlay" aria-hidden="true"></div>
    <!-- scene provider：平台 Canvas 场景（full=自带底色全量场景；ambient=光晕+稀疏粒子铺在渐变底之上）；
         挂载顺序在 page-overlay 之后，装饰层位于压暗遮罩之上、内容层（z-index:2）之下 -->
    <LoginBackground v-if="sceneMode" :key="sceneMode" :mode="sceneMode" :tone-rgb="sceneToneRgb" />
    <header class="site-header">
      <div class="brand-lockup">
        <img v-if="headerLogoUrl" class="brand-logo" :src="headerLogoUrl" alt="" />
        <SpSvgIcon v-else name="logo" :width="isPortalLayout ? 32 : 36" :height="isPortalLayout ? 34 : 38" />
        <div>
          <strong>{{ appearance.displayName }}</strong>
          <span>{{ headerSubtitle }}</span>
        </div>
      </div>
      <div class="header-actions">
        <span class="header-status"><SpIcon name="icon-check-circle-fill" /> {{ t('authPage.connectionSecure') }}</span>
        <SpThemeToggle v-if="showThemeToggle" :theme="theme" @toggle="toggleTheme" />
      </div>
    </header>

    <section class="login-content" :class="{ 'has-brand-visual': brandVisualVisible }">
      <!-- 品牌文案块：同租户 OAuth 认证族统一主题（PORTAL_FORM + 平台场景 + 外观已解析，
           含登录/注册/找回密码/MFA/授权/登出确认/错误页与管理端预览）；
           标题/描述优先租户外观配置，未配置回落平台默认；眉标/盾徽/统计行为平台固定能力，不随租户 -->
      <section v-if="brandVisualVisible" class="brand-visual">
        <div class="visual-eyebrow">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <defs>
              <linearGradient id="oauth-stage-shield-gradient" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
                <stop stop-color="#12bff1" />
                <stop offset="0.5" stop-color="#2440ee" />
                <stop offset="1" stop-color="#6517ee" />
              </linearGradient>
            </defs>
            <path d="M12 2 4 6v6c0 5 3.4 8.4 8 10 4.6-1.6 8-5 8-10V6l-8-4Z" fill="url(#oauth-stage-shield-gradient)" />
            <path d="m8.7 11.6 2.2 2.2 4.4-4.4" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          下一代智能认证中枢 · OAuth 2.1 / FIDO2
        </div>
        <div class="visual-title">
          <template v-if="!brandCopy.customized">一个身份，<br /><em>安全通行</em>所有系统</template>
          <template v-else>{{ brandCopy.title }}</template>
        </div>
        <p class="visual-sub">
          <template v-if="!brandCopy.customized">
            <span class="sub-lead">认证无感，安全留痕</span>——编排式认证流调度 Passkey 免密与自适应多因素，访问丝滑无感，全程留痕可溯。
          </template>
          <template v-else>{{ brandCopy.description }}</template>
        </p>
        <div class="visual-stats">
          <div class="stat"><b>无感</b><span>免密通行</span></div>
          <div class="stat"><b>自适应</b><span>风险策略</span></div>
          <div class="stat"><b>留痕</b><span>全程可溯</span></div>
        </div>
      </section>
      <div v-if="appearance.layout !== 'MINIMAL' && !isPortalLayout" class="intro">
        <h1>{{ appearance.title }}</h1>
        <p>{{ appearance.description }}</p>
      </div>

      <div class="login-panel">
        <aside v-if="!isPortalLayout && (appearance.layout === 'SPLIT' || hasSlot('aside'))" class="identity-panel">
          <div class="identity-head">
            <div class="identity-mark"><SpIcon name="icon-safe" /></div>
            <p class="identity-kicker">{{ appearance.displayName }}</p>
          </div>
          <h2>{{ appearance.title }}</h2>
          <p class="identity-description">{{ appearance.description }}</p>
          <ul>
            <li>
              <span class="benefit-icon"><SpIcon name="icon-safe" /></span>
              <span
                ><strong>{{ t('authPage.benefitGovernanceTitle') }}</strong
                ><small>{{ t('authPage.benefitGovernanceDesc') }}</small></span
              >
            </li>
            <li>
              <span class="benefit-icon"><SpIcon name="icon-user-group" /></span>
              <span
                ><strong>{{ t('authPage.benefitIdentityTitle') }}</strong
                ><small>{{ t('authPage.benefitIdentityDesc') }}</small></span
              >
            </li>
            <li>
              <span class="benefit-icon"><SpIcon name="icon-code" /></span>
              <span
                ><strong>{{ t('authPage.benefitProtocolTitle') }}</strong
                ><small>{{ t('authPage.benefitProtocolDesc') }}</small></span
              >
            </li>
          </ul>
          <div class="identity-footer"><SpIcon name="icon-lock" /> {{ t('authPage.identityFooter') }}</div>
          <article
            v-for="item in slotItems('aside').filter((entry) => entry.component === 'BRAND_INTRO')"
            :key="`${item.component}-${item.variant}`"
            class="auth-slot-aside"
          >
            <h3>{{ safeSlotText(item.props?.title, appearance.displayName) }}</h3>
            <p>{{ safeSlotText(item.props?.description, appearance.description) }}</p>
          </article>
        </aside>
        <div class="workspace-inner">
          <div v-for="item in slotItems('preForm')" :key="`${item.component}-${item.variant}`" class="auth-slot-pre">
            <SpAlert
              v-if="item.component === 'SECURITY_NOTICE'"
              type="warning"
              :closable="false"
              :title="safeSlotText(item.props?.description, t('authPage.securityNoticeFallback'))"
            />
          </div>
          <slot />
        </div>
      </div>
      <!-- target 路由（help-center/terms/privacy 页面）尚未建设：先以非交互文本呈现租户文案，避免死链接。 -->
      <div v-for="item in slotItems('postForm')" :key="`${item.component}-${item.variant}`" class="auth-slot-post">
        <span v-if="item.component === 'HELP_LINK' || item.component === 'TERMS_LINK'">{{
          safeSlotText(item.props?.text, t('authPage.helpFallback'))
        }}</span>
      </div>
    </section>

    <footer class="oauth-footer">
      <template v-for="item in footerLinks" :key="`${item.label}-${item.target}`">
        <span>{{ item.label }}</span
        ><i></i>
      </template>
      <span>{{ footerCopyright }}</span>
    </footer>
  </main>
</template>

<script lang="ts" setup>
  import { computed, onBeforeUnmount, watch, ref } from 'vue';
  import { useRoute } from 'vue-router';
  import { useI18n } from 'vue-i18n';
  import { SpThemeToggle } from '@sparkzxl/ui-components';
  import masterAuthPageAppearance from '@/config/auth-page.master.json';
  import { appName } from '@/config/app-name';
  import { getPublicTenantLoginPolicy } from '@/api/public-auth';
  import { loadCachedAppearance, saveCachedAppearance } from '@/utils/auth-appearance-cache';
  import {
    DEFAULT_AUTH_PAGE_APPEARANCE,
    buildAuthPageStyle,
    resolveAuthPageAppearance,
    type ResolvedAuthPageAppearance,
  } from '@/utils/auth-page-appearance';
  import type { AuthPageAppearance } from '@/api/public-auth';
  import { isMasterTenant, resolveAppearanceTenant } from '@/config/tenant-auth.config';
  import { useThemeToggle } from '@/hooks/use-theme-toggle';
  import LoginBackground from './LoginBackground.vue';

  // ===== 背景层可插拔化：Backdrop resolver（单一真相源，纯函数） =====
  // 把「谁生效」从 CSS 覆盖链收敛为显式计算；优先级顺序固定：租户资产 > 平台场景 > 命名渐变。
  type SceneMode = 'full' | 'ambient' | 'none';

  const LAYOUT_SCENE_MODE: Record<string, SceneMode> = {
    PORTAL_FORM: 'full', // 右锚构图，全量场景
    SPLIT: 'ambient', // 居中半透明面板：光晕+稀疏粒子，无网络/几何/脉冲
    SHOWCASE: 'ambient',
    COMPACT: 'ambient',
    MINIMAL: 'none', // 全透明面板，保持极简本意，渐变兜底
  };

  type BackdropProvider =
    | { kind: 'asset'; light: string; dark?: string } // 租户资产（最高优先级）
    | { kind: 'scene'; mode: SceneMode } // 平台 Canvas 场景
    | { kind: 'gradient'; preset: ResolvedAuthPageAppearance['background'] }; // 平台命名渐变兜底

  const resolveBackdropProvider = (value: ResolvedAuthPageAppearance): BackdropProvider => {
    if (value.backgroundAssetUrl) {
      return { kind: 'asset', light: value.backgroundAssetUrl, dark: value.darkBackgroundAssetUrl };
    }
    // CENTERED（默认外观基线）不在场景表内：与 SPLIT 等居中面板布局同档按 ambient 处理。
    const mode = LAYOUT_SCENE_MODE[value.layout] ?? 'ambient';
    if (mode !== 'none') return { kind: 'scene', mode };
    return { kind: 'gradient', preset: value.background };
  };

  // appearanceTenant is display-only; it must never select an authenticated tenant/client.
  const props = defineProps<{ previewAppearance?: AuthPageAppearance; appearanceTenant?: string }>();
  const { theme, toggleTheme } = useThemeToggle();
  const { t } = useI18n();
  const showThemeToggle = computed(() => !props.previewAppearance);

  const route = useRoute();
  const resolveMasterAuthPageAppearance = () => ({
    ...resolveAuthPageAppearance(masterAuthPageAppearance as AuthPageAppearance),
    displayName: `${appName}统一认证平台`,
  });
  const appearance = ref<ResolvedAuthPageAppearance>(DEFAULT_AUTH_PAGE_APPEARANCE);
  const isPortalLayout = computed(() => appearance.value.layout === 'PORTAL_FORM');
  const hasPortalAsset = computed(() => isPortalLayout.value && Boolean(appearance.value.backgroundAssetUrl));
  const hasBgAsset = computed(() => !isPortalLayout.value && Boolean(appearance.value.backgroundAssetUrl));
  const headerSubtitle = computed(() => (isPortalLayout.value ? t('authPage.subtitlePortal') : t('authPage.subtitleDefault')));
  // ===== Backdrop 装配：resolver 输出 → 场景组件挂载 / 渐变底类 / 场景主色 =====
  const backdrop = computed(() => resolveBackdropProvider(appearance.value));
  // scene provider 挂载档位（resolver 不产出 scene+none 组合，none 已落 gradient 兜底）
  const sceneMode = computed<'full' | 'ambient' | null>(() => {
    const { value } = backdrop;
    return value.kind === 'scene' && value.mode !== 'none' ? value.mode : null;
  });
  // 命名渐变底类：gradient 兜底本体；scene ambient 以其作底。asset / full 场景不挂渐变类。
  const presetBackgroundClass = computed(() => {
    const { value } = backdrop;
    if (value.kind === 'gradient' || (value.kind === 'scene' && value.mode === 'ambient')) {
      return `background-${appearance.value.background.toLowerCase().replace('_', '-')}`;
    }
    return '';
  });
  // 场景主色三元组：与认证页 --oauth-primary 同源（租户 primaryColor 变更 → 场景色跟随）。
  const sceneToneRgb = computed(() => {
    const raw = appearance.value.primaryColor;
    const hex = /^#[0-9a-f]{6}$/.test(raw) ? raw : DEFAULT_AUTH_PAGE_APPEARANCE.primaryColor;
    return `${Number.parseInt(hex.slice(1, 3), 16)}, ${Number.parseInt(hex.slice(3, 5), 16)}, ${Number.parseInt(hex.slice(5, 7), 16)}`;
  });
  // ===== 品牌文案块：同租户 OAuth 认证族（登录/注册/找回密码/MFA/授权/登出确认/错误页）统一主题 =====
  // 展示条件 = 租户外观已解析（含 master 与管理端预览；无租户兜底页不可解析，天然不出现）
  // + PORTAL_FORM + 平台场景（无租户资产）。标题/描述优先租户外观配置，未配置回落平台默认；
  // 眉标/盾徽/统计行为平台固定能力，不随租户。
  const appearanceResolved = ref(false);
  const brandVisualVisible = computed(() => isPortalLayout.value && sceneMode.value === 'full' && appearanceResolved.value);
  // 标题/描述优先租户外观配置（品牌化文案生效）；与平台基线文案一致视为「未配置」，回落平台默认。
  const brandCopy = computed(() => ({
    customized:
      appearance.value.title !== DEFAULT_AUTH_PAGE_APPEARANCE.title ||
      appearance.value.description !== DEFAULT_AUTH_PAGE_APPEARANCE.description,
    title: appearance.value.title,
    description: appearance.value.description,
  }));
  type SlotItem = { component: string; variant: string; props?: Record<string, unknown> };
  const authPageStyle = computed(() => {
    const style = buildAuthPageStyle(appearance.value);
    const asset = appearance.value.backgroundAssetUrl;
    if (!asset) return style;
    // 明暗双张:暗色资产走 CSS 变量,由 :root[data-theme='dark'] 规则选择,未配置回落亮色资产。
    const darkAsset = appearance.value.darkBackgroundAssetUrl;
    const prefix = isPortalLayout.value ? '--oauth-portal-asset' : '--oauth-bg-asset';
    const vars: Record<string, string> = { ...style, [prefix]: `url(${asset})` };
    if (darkAsset) vars[`${prefix}-dark`] = `url(${darkAsset})`;
    return vars;
  });
  const slotItems = (slot: string): SlotItem[] => (Array.isArray(appearance.value.slots[slot]) ? appearance.value.slots[slot] : []);
  const hasSlot = (slot: string) => slotItems(slot).length > 0;
  const headerLogoUrl = computed(() => {
    const header = slotItems('header').find((item) => item.component === 'BRAND_HEADER');
    const value = header?.props?.logoAssetUrl;
    return typeof value === 'string' && value.startsWith('/public/auth-assets/') ? value : undefined;
  });
  const safeSlotText = (value: unknown, fallback: string) =>
    typeof value === 'string' && value.length <= 160 && !/[<>]/.test(value) ? value : fallback;
  const footerLinks = computed(() => {
    const configured = slotItems('footer').some((item) => item.component === 'FOOTER_LINKS');
    return configured
      ? [
          { label: t('authPage.privacyPolicy'), target: 'privacy' },
          { label: t('authPage.terms'), target: 'terms' },
        ]
      : [
          { label: t('authPage.privacyShort'), target: 'privacy' },
          { label: t('authPage.terms'), target: 'terms' },
        ];
  });
  const footerCopyright = computed(() => {
    const footer = slotItems('footer').find((item) => item.component === 'FOOTER_LINKS');
    return safeSlotText(footer?.props?.copyright, t('authPage.copyrightFallback'));
  });

  // 浏览器标签维度的租户标识：认证页壳层把品牌展示名同步到 document.title；
  // 管理端预览（previewAppearance）不接管标题，离开壳层时恢复应用默认标题。
  const syncAuthPageTitle = () => {
    if (props.previewAppearance) return;
    document.title = appearance.value.displayName;
  };

  watch(
    [() => props.previewAppearance, () => props.appearanceTenant, () => route.params.tenant],
    async (_, __, onCleanup) => {
      let stale = false;
      onCleanup(() => {
        stale = true;
      });
      appearance.value = DEFAULT_AUTH_PAGE_APPEARANCE;
      // 「外观已解析」标记：租户/master/预览路径置真；无租户兜底页保持假（品牌块随之隐藏）。
      appearanceResolved.value = false;
      if (props.previewAppearance) {
        appearance.value = resolveAuthPageAppearance(props.previewAppearance);
        appearanceResolved.value = true;
        return;
      }
      const tenant = resolveAppearanceTenant(route.params.tenant, props.appearanceTenant);
      if (!tenant) {
        // 无租户兜底路由（/auth/error、/auth/logout-confirm 裸路径，含非法租户参数）：
        // 不可解析租户外观时统一走 master 平台布局（2026-12-04 用户裁决），不再回落 Apollo Identity 默认。
        appearance.value = resolveMasterAuthPageAppearance();
        appearanceResolved.value = true;
        syncAuthPageTitle();
        return;
      }
      if (isMasterTenant(tenant)) {
        appearance.value = resolveMasterAuthPageAppearance();
        appearanceResolved.value = true;
        syncAuthPageTitle();
        return;
      }
      // 缓存命中先渲染上次外观（消除布局跳变），TTL 内直接免拉取；
      // appearance=null 是「平台默认外观」负缓存哨兵，未配品牌的租户同样免拉取；
      // 超期仍先渲染缓存值再后台刷新，拉取失败保留缓存外观而非回落默认。
      const cached = loadCachedAppearance(tenant);
      if (cached) {
        appearance.value = resolveAuthPageAppearance(cached.appearance);
        appearanceResolved.value = true;
        syncAuthPageTitle();
        if (cached.fresh) return;
      }
      try {
        const policy = await getPublicTenantLoginPolicy(tenant);
        if (stale) return;
        appearance.value = resolveAuthPageAppearance(policy.appearance);
        appearanceResolved.value = true;
        saveCachedAppearance(tenant, policy.appearance ?? null);
        syncAuthPageTitle();
      } catch {
        if (!stale && !cached) appearance.value = DEFAULT_AUTH_PAGE_APPEARANCE;
      }
    },
    { immediate: true },
  );

  onBeforeUnmount(() => {
    if (!props.previewAppearance) document.title = appName;
  });
</script>

<style lang="less" scoped>
  .oauth-login {
    position: relative;
    isolation: isolate;
    display: flex;
    min-height: 100vh;
    flex-direction: column;
    overflow: hidden;
    padding: 28px clamp(24px, 5vw, 76px) 24px;
    box-sizing: border-box;
    font-family: var(--oauth-font-family), serif;
    background-color: var(--oauth-stage-bg);
    background-position: center;
    background-size: cover;
    color: var(--oauth-text-heading);
  }

  .page-overlay {
    position: absolute;
    inset: 0;
    z-index: 0;
    background: var(--oauth-stage-overlay);
  }

  .background-calm-blue {
    background-image: linear-gradient(135deg, #eef5ff 0%, #f7f9fc 54%, #e7efff 100%);
  }

  .background-aurora {
    background-image: linear-gradient(135deg, #eefaf6 0%, #f6f8ff 52%, #e9efff 100%);
  }

  .background-graphite {
    background-image: linear-gradient(135deg, #f1f3f6 0%, #f8f9fb 55%, #e8ebf0 100%);
  }

  .background-sunrise {
    background-image: linear-gradient(135deg, #fff7ed 0%, #ffedd5 52%, #eef2ff 100%);
  }

  .background-midnight {
    background-image: linear-gradient(135deg, #eef2ff 0%, #e2e8f0 54%, #edf2f7 100%);
  }

  .background-portal-blue {
    background-image:
      radial-gradient(circle at 12% 18%, rgba(255, 255, 255, 0.42), transparent 30%),
      radial-gradient(circle at 72% 82%, rgba(2, 77, 134, 0.16), transparent 36%),
      linear-gradient(135deg, #bcdbf9 0%, #a8d0f8 48%, #a5ccf5 100%);
  }

  // 租户背景资产(非门户布局):类+变量承载,暗色规则按主题选择、未配暗色资产回落亮色图。
  .oauth-login.has-bg-asset {
    background-image: var(--oauth-bg-asset);
  }

  :root[data-theme='dark'] .oauth-login.has-bg-asset {
    background-image: var(--oauth-bg-asset-dark, var(--oauth-bg-asset));
  }

  .site-header,
  .login-content,
  .oauth-footer {
    position: relative;
    z-index: 2;
  }

  .site-header {
    --sp-theme-toggle-color: var(--oauth-text-secondary);
    --sp-theme-toggle-hover-color: var(--oauth-text-heading);
    --sp-theme-toggle-hover-bg: rgb(125 157 216 / 16%);

    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .header-actions {
    display: flex;
    flex: none;
    align-items: center;
    gap: 8px;
  }

  .brand-lockup {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: 11px;
  }
  .brand-logo {
    width: 38px;
    height: 38px;
    object-fit: contain;
  }
  .auth-slot-post {
    margin-top: 14px;
    color: var(--oauth-text-secondary);
    font-size: 13px;
  }
  .auth-slot-pre {
    margin-bottom: 14px;
  }
  .auth-slot-aside {
    margin-top: 24px;
    padding-top: 18px;
    border-top: 1px solid var(--oauth-identity-border);
  }
  .auth-slot-aside h3 {
    margin: 0 0 8px;
    color: var(--oauth-text-heading);
    font-size: 15px;
  }
  .auth-slot-aside p {
    margin: 0;
    color: var(--oauth-text-body);
    font-size: 13px;
    line-height: 1.7;
  }

  .brand-lockup strong {
    display: block;
    overflow: hidden;
    color: var(--oauth-text-heading);
    font-size: 20px;
    font-weight: 650;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .brand-lockup span {
    display: block;
    margin-top: 3px;
    color: var(--oauth-brand-subtitle);
    font-size: 11px;
    letter-spacing: 0.13em;
  }

  .header-status {
    display: flex;
    flex: none;
    align-items: center;
    gap: 7px;
    font-size: 12px;
  }

  .header-status :deep(.anticon) {
    color: var(--sp-color-strong-success);
  }

  .login-content {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 28px 0 34px;
  }

  .intro {
    width: min(100%, 720px);
    margin-bottom: 26px;
    text-align: center;
  }

  .intro h1 {
    margin: 0;
    overflow-wrap: anywhere;
    color: var(--oauth-text-heading);
    font-size: clamp(24px, 3vw, 34px);
    font-weight: 600;
    line-height: 1.25;
  }

  .intro p {
    margin: 10px auto 0;
    max-width: 620px;
    color: var(--oauth-text-body);
    font-size: 14px;
    line-height: 1.7;
    overflow-wrap: anywhere;
  }

  .login-panel {
    display: grid;
    width: min(100%, 560px);
    grid-template-columns: minmax(0, 1fr);
    overflow: hidden;
    border-radius: var(--oauth-card-radius);
    background: rgba(var(--oauth-surface-rgb), var(--oauth-surface-alpha));
    box-shadow: var(--oauth-panel-shadow);
    color: var(--oauth-text-heading);
  }

  .layout-split .login-panel {
    width: min(100%, 880px);
    grid-template-columns: minmax(250px, 0.86fr) minmax(380px, 1fr);
  }

  .layout-compact .login-panel {
    width: min(100%, 460px);
  }
  .layout-compact .workspace-inner {
    padding: 18px 22px;
  }
  .layout-showcase .login-panel {
    width: min(100%, 1040px);
    grid-template-columns: minmax(320px, 1fr) minmax(400px, 0.9fr);
  }
  .layout-showcase .identity-panel {
    padding: 48px 44px;
  }

  .identity-panel {
    padding: 38px 36px 32px;
    border-right: 1px solid var(--oauth-identity-border);
    background: var(--oauth-identity-bg);
  }

  .identity-head {
    display: flex;
    align-items: center;
    gap: 11px;
    margin-bottom: 22px;
  }

  .identity-mark {
    display: grid;
    width: 42px;
    height: 42px;
    flex: none;
    border-radius: 12px;
    background: var(--oauth-identity-mark-bg);
    color: var(--oauth-primary);
    place-items: center;
    font-size: 22px;
  }

  .identity-kicker {
    margin: 0;
    overflow: hidden;
    color: var(--oauth-primary);
    font-size: 12px;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .identity-panel h2 {
    margin: 0;
    overflow-wrap: anywhere;
    font-size: 25px;
    font-weight: 650;
    line-height: 1.35;
  }

  .identity-description {
    margin: 10px 0 0;
    color: var(--oauth-text-body);
    font-size: 13px;
    line-height: 1.7;
    overflow-wrap: anywhere;
  }

  .identity-panel ul {
    display: grid;
    gap: 18px;
    padding: 0;
    margin: 32px 0 0;
    list-style: none;
  }

  .identity-panel li {
    display: flex;
    align-items: center;
    gap: 11px;
  }

  .benefit-icon {
    display: grid;
    flex: none;
    width: 31px;
    height: 31px;
    border: 1px solid var(--oauth-benefit-border);
    border-radius: 9px;
    background: var(--oauth-benefit-bg);
    color: var(--oauth-primary);
    place-items: center;
  }

  .identity-panel li strong,
  .identity-panel li small {
    display: block;
  }

  .identity-panel li strong {
    font-size: 13px;
    font-weight: 600;
  }

  .identity-panel li small {
    margin-top: 3px;
    color: var(--oauth-text-secondary);
    font-size: 11.5px;
  }

  .identity-footer {
    display: flex;
    align-items: center;
    gap: 7px;
    margin-top: 42px;
    color: var(--oauth-text-secondary);
    font-size: 11px;
  }

  .workspace-inner {
    display: grid;
    width: 100%;
    align-items: center;
    padding: calc(28px * var(--oauth-stage-density)) calc(38px * var(--oauth-stage-density));
    box-sizing: border-box;
  }

  .layout-minimal .login-panel {
    width: min(100%, 500px);
    background: transparent;
    box-shadow: none;
  }

  .layout-minimal .workspace-inner {
    padding: 0;
  }

  .layout-portal-form {
    // 门户主体背景由 scene provider（LoginBackground，full 档）承载：底色渐变/细网格/噪点
    // 与全量 Canvas 场景（光晕/节点网络/数据脉冲/漂浮几何/光粒子）内聚在组件内。
    // 旧插画层（auth-portal-scene*.svg、::before 呼吸光晕、点阵底纹）已随背景可插拔化拆除；
    // SVG 文件留仓不删，仅停止引用。租户资产走 has-portal-asset 覆盖，完整呈现不叠加装饰。
    padding: 0;
  }

  // 租户配置受控背景资产时，资产覆盖整个主体背景，不再叠加平台场景装饰。
  .layout-portal-form.has-portal-asset {
    background-image: var(--oauth-portal-asset);
    background-position: center;
    background-size: cover;
  }

  .layout-portal-form .site-header {
    --sp-theme-toggle-color: var(--oauth-topbar-text-secondary);
    --sp-theme-toggle-hover-color: var(--oauth-topbar-text);
    --sp-theme-toggle-hover-bg: var(--oauth-topbar-hover-bg);

    min-height: var(--sp-navbar-height);
    padding: 0 clamp(20px, 5vw, 78px);
    color: var(--oauth-topbar-text);
    border-bottom: 1px solid var(--oauth-topbar-border);
    background: var(--oauth-topbar-bg);
    box-shadow: none;
  }

  .layout-portal-form .brand-logo {
    width: 32px;
    height: 34px;
  }

  .layout-portal-form .brand-lockup strong {
    color: var(--oauth-topbar-text);
    font-size: 19px;
    letter-spacing: -0.01em;
  }

  .layout-portal-form .brand-lockup span {
    margin-top: 2px;
    color: var(--oauth-topbar-text-tertiary);
    font-size: 10px;
    letter-spacing: 0.12em;
  }

  .layout-portal-form .header-status {
    color: var(--oauth-topbar-text-secondary);
  }

  .layout-portal-form .login-content {
    position: relative;
    display: grid;
    width: 100%;
    max-width: 1760px;
    grid-template-columns: minmax(0, 1fr);
    align-items: center;
    justify-items: end;
    padding: 38px clamp(28px, 6vw, 96px) 48px;
    margin: 0 auto;
    box-sizing: border-box;
    background: transparent;
  }

  // ===== 登录页品牌文案块（PORTAL_FORM + 平台场景 + 登录路由）：左锚视觉 + 右锚卡片 =====
  .login-content.has-brand-visual {
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    justify-items: stretch;

    .login-panel {
      justify-self: center;
    }
  }

  .brand-visual {
    position: relative;
    display: flex;
    min-width: 0;
    flex-direction: column;
    justify-content: center;
    grid-column: 1;
    /* 拉满整列高度：品牌文案块保持垂直居中。 */
    align-self: stretch;
    padding: 0 24px;
  }

  .visual-eyebrow {
    display: inline-flex;
    gap: 8px;
    align-items: center;
    align-self: flex-start;
    padding: 6px 13px;
    border: 1px solid rgba(var(--sp-primary-rgb-6), 20%);
    border-radius: 13px;
    background: rgba(var(--sp-primary-rgb-6), 10%);
    color: rgb(var(--sp-primary-rgb-6));
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.02em;
    backdrop-filter: blur(4px);
  }

  .visual-title {
    margin-top: 32px;
    overflow-wrap: anywhere;
    color: var(--oauth-text-heading);
    font-size: 46px;
    font-weight: 700;
    letter-spacing: 0.5px;
    line-height: 54px;

    em {
      color: var(--oauth-primary);
      font-style: normal;
    }
  }

  .visual-sub {
    max-width: 540px;
    margin: 26px 0 0;
    overflow-wrap: anywhere;
    color: var(--oauth-text-body);
    font-size: 16px;
    line-height: 28px;

    .sub-lead {
      color: var(--oauth-primary);
      font-weight: 600;
    }
  }

  .visual-stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
    gap: 14px;
    margin-top: 40px;
  }

  .visual-stats .stat {
    display: flex;
    height: 84px;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    border: 1px solid var(--oauth-divider);
    border-radius: 16px;
    background: color-mix(in srgb, var(--oauth-surface) 72%, transparent);
    text-align: center;
  }

  .visual-stats .stat b {
    display: block;
    color: var(--oauth-text-heading);
    font-size: 20px;
    font-weight: 700;
    line-height: 24px;
  }

  .visual-stats .stat span {
    margin-top: 7px;
    color: var(--oauth-text-secondary);
    font-size: 11px;
    line-height: 16px;
  }

  // 暗色文案块适配：eyebrow 胶囊换暗底；文字色走 --oauth-text-*（随主题自动取值）。
  [data-theme='dark'] .brand-visual .visual-eyebrow {
    border-color: rgba(var(--sp-primary-rgb-6), 30%);
    background: rgba(255, 255, 255, 0.07);
  }

  @media (max-width: 1280px) {
    .brand-visual {
      padding: 0 24px 0 40px;
    }

    .visual-title {
      font-size: 38px;
      line-height: 46px;
    }

    .visual-sub {
      font-size: 15px;
    }
  }

  .layout-portal-form .login-panel {
    position: relative;
    z-index: 2;
    width: min(100%, 430px);
    min-height: var(--oauth-portal-card-min-height);
    align-content: center;
    border: 1px solid var(--oauth-surface-border);
    border-radius: 22px;
    background: var(--oauth-surface);
    box-shadow: var(--oauth-panel-shadow);
  }

  .layout-portal-form .workspace-inner {
    padding: calc(36px * var(--oauth-stage-density)) calc(34px * var(--oauth-stage-density)) calc(32px * var(--oauth-stage-density));
  }

  .layout-portal-form :deep(.login-card),
  .layout-portal-form :deep(.public-card),
  .layout-portal-form :deep(.oauth-verification-card),
  .layout-portal-form :deep(.authorize-card),
  .layout-portal-form :deep(.preview-card) {
    width: 100%;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }

  .layout-portal-form .oauth-footer {
    min-height: var(--sp-shell-footer-height);
    padding: 0 20px;
    margin-top: 0;
    border-top: 1px solid var(--oauth-divider);
    background: var(--oauth-surface);
  }

  .oauth-footer {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    margin-top: 18px;
    color: var(--oauth-footer-text);
    font-size: 12px;
  }

  .oauth-footer i {
    width: 1px;
    height: 11px;
    background: var(--oauth-divider);
  }

  :root[data-theme='dark'] .background-calm-blue {
    background-image: linear-gradient(135deg, #071431 0%, #080d1d 58%, #0a1836 100%);
  }

  :root[data-theme='dark'] .background-aurora {
    background-image: linear-gradient(135deg, #052427 0%, #08111f 56%, #0b1730 100%);
  }

  :root[data-theme='dark'] .background-graphite {
    background-image: linear-gradient(135deg, #141821 0%, #0d1017 58%, #191d27 100%);
  }

  :root[data-theme='dark'] .background-sunrise {
    background-image: linear-gradient(135deg, #251b19 0%, #151a24 55%, #0b1220 100%);
  }

  :root[data-theme='dark'] .background-midnight {
    background-image: linear-gradient(135deg, #05070f 0%, #080d1d 55%, #0b1428 100%);
  }

  :root[data-theme='dark'] .background-portal-blue {
    background-image: linear-gradient(135deg, #0b2745 0%, #081d38 48%, #06182f 100%);
  }

  :root[data-theme='dark'] .layout-portal-form .oauth-footer {
    border-color: var(--oauth-divider);
    background: rgb(var(--oauth-surface-rgb));
    box-shadow: none;
  }

  :root[data-theme='dark'] .layout-portal-form .login-panel {
    border-color: var(--oauth-surface-border);
    background: rgb(var(--oauth-surface-rgb));
    box-shadow: 0 22px 60px rgba(0, 0, 0, 0.4);
  }

  // 租户受控背景资产在暗色下同样完整覆盖，不叠加暗色插画；配置了暗色资产则按主题切换。
  :root[data-theme='dark'] .layout-portal-form.has-portal-asset {
    background-image: var(--oauth-portal-asset-dark, var(--oauth-portal-asset));
    background-position: center;
    background-size: cover;
  }

  @media (max-width: 1000px) {
    // 窄屏：品牌文案块收起（场景装饰由 LoginBackground 画布内判断收窄），卡片居中。
    .layout-portal-form .login-content {
      justify-items: center;
    }

    .layout-portal-form .login-content.has-brand-visual {
      grid-template-columns: minmax(0, 1fr);
      justify-items: center;
    }

    .brand-visual {
      display: none;
    }
  }

  @media (max-width: 700px) {
    .oauth-login {
      padding: 20px 16px 18px;
    }

    .header-status {
      display: none;
    }

    .brand-lockup strong {
      font-size: 18px;
    }

    .login-content {
      padding-top: 30px;
    }

    .intro {
      margin-bottom: 20px;
    }

    .intro h1 {
      font-size: 24px;
    }

    .login-panel,
    .layout-split .login-panel,
    .layout-showcase .login-panel {
      display: block;
      width: min(100%, 480px);
    }

    .identity-panel {
      display: none;
    }

    .workspace-inner {
      padding: 24px 20px;
    }

    .layout-minimal .workspace-inner {
      padding: 0;
    }

    .layout-portal-form {
      padding: 0;
    }

    .layout-portal-form .site-header {
      height: var(--sp-navbar-height);
      padding: 0 18px;
    }

    .layout-portal-form .login-content {
      padding: 28px 16px 34px;
    }

    .layout-portal-form .workspace-inner {
      padding: 25px 20px 27px;
    }

    .layout-portal-form .login-panel {
      width: min(100%, 452px);
    }
  }
</style>

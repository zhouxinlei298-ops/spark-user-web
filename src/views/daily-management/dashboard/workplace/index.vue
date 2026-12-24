<template>
  <div class="workspace-container">
    <SpASpin :spinning="Boolean(loading)" style="width: 100%">
      <div class="home-layout">
        <section class="overview-panel">
          <div class="welcome-overview">
            <div class="welcome-hero">
              <span class="hero-orbit" aria-hidden="true"></span>
              <div class="hero-copy">
                <div class="welcome-text">{{ heroGreeting }}</div>
                <div class="hero-title">{{ appName }} 统一身份平台</div>
                <div class="hero-desc">
                  面向多租户、多应用、多身份源的统一身份与访问管理平台，提供认证、授权、审计、安全治理与平台运营能力。
                </div>
              </div>
              <div class="hero-actions">
                <SpAButton v-if="resourceAction" type="primary" class="hero-primary-btn" @click="jumpRoute(resourceAction.routeName)">
                  <template #icon><SpIcon type="iconfont" :icon="resourceAction.icon" :size="16" /></template>
                  {{ resourceAction.label }}
                </SpAButton>
                <SpAButton
                  v-if="canAccessRoute('IamObservabilityEventAudit')"
                  class="hero-secondary-btn"
                  @click="jumpRoute('IamObservabilityEventAudit')"
                >
                  <template #icon><SpIcon type="iconfont" icon="icon-log" :size="16" /></template>
                  安全审计
                </SpAButton>
              </div>
            </div>
            <div class="overview-grid">
              <button
                v-for="item in overviewMetrics"
                :key="item.label"
                class="overview-item"
                type="button"
                @click="jumpRoute(item.routeName)"
              >
                <span class="overview-icon"><SpIcon type="iconfont" :icon="item.icon" :size="24" /></span>
                <span class="overview-copy">
                  <span class="overview-label">{{ item.label }}</span>
                  <strong
                    >{{ item.value.toLocaleString() }}<small>{{ item.unit }}</small></strong
                  >
                </span>
              </button>
            </div>
          </div>
        </section>

        <section class="surface resource-panel">
          <div class="surface-heading resource-heading">
            <div class="heading-title">
              <span class="heading-icon"><SpIcon name="icon-apps" /></span>
              <div>
                <h2>功能介绍</h2>
                <p class="heading-subtitle">平台业务能力介绍</p>
              </div>
            </div>
          </div>
          <p class="resource-intro"> 统一身份平台覆盖统一认证、用户组织、应用安全与审计运维能力。 </p>
          <div class="feature-grid">
            <div v-for="feature in featureItems" :key="feature.title" class="feature-card">
              <span class="feature-icon"><SpIcon type="iconfont" :icon="feature.icon" :size="24" /></span>
              <span class="feature-copy">
                <span class="feature-title">{{ feature.title }}</span>
                <span class="feature-desc">{{ feature.description }}</span>
              </span>
            </div>
          </div>
        </section>

        <section class="surface account-panel">
          <div class="account-topline">
            <SpAAvatar :size="48" class="account-avatar">{{ userInitial }}</SpAAvatar>
            <div class="account-copy">
              <strong>{{ userName }}</strong>
              <span>ID：{{ userStore.id || '当前会话' }}</span>
            </div>
            <button class="account-action" type="button" title="个人设置" @click="jumpRoute('setting')">
              <SpIcon name="icon-launch" />
            </button>
          </div>
          <div class="account-details">
            <div v-for="item in accountDetails" :key="item.label">
              <span>{{ item.label }}</span>
              <strong :title="item.value">{{ item.value }}</strong>
            </div>
          </div>
        </section>

        <section class="surface status-panel">
          <div class="surface-heading">
            <div class="heading-title">
              <span class="heading-icon"><SpIcon name="icon-check-circle" /></span>
              <div>
                <h2>平台状态</h2>
                <p class="heading-subtitle">统一认证服务运行情况</p>
              </div>
            </div>
            <span class="status-good"><i></i>正常</span>
          </div>
          <div class="status-highlight">
            <div class="status-highlight-title">统一认证服务</div>
            <strong>运行正常</strong>
            <span>OAuth 2.0 · OIDC · SAML</span>
          </div>
          <div class="status-list">
            <div
              ><span>待处理工单</span><strong>{{ numberOf(workOrderData?.pendingWorkOrderCount) }}</strong></div
            >
            <div
              ><span>应用客户端</span><strong>{{ numberOf(authAccessData?.applicationClientCount) }}</strong></div
            >
            <div
              ><span>身份源</span><strong>{{ numberOf(authAccessData?.socialIdentitySourceCount) }}</strong></div
            >
          </div>
        </section>

        <section class="surface security-summary-panel">
          <div class="surface-heading">
            <div class="heading-title">
              <span class="heading-icon"><SpIcon name="icon-safe" /></span>
              <div>
                <h2>认证与安全</h2>
                <p class="heading-subtitle">最近 30 天认证访问与安全治理</p>
              </div>
            </div>
            <span class="status-good"><i></i>运行稳定</span>
          </div>
          <div class="security-layout">
            <div class="security-logs">
              <div class="security-logs-heading">
                <span>登录趋势（近 7 日）</span>
                <SpATypographyLink @click="jumpRoute('LoginLogManagement')">查看更多</SpATypographyLink>
              </div>
              <SpChart v-if="loginTrendData.length" class="security-trend" :options="loginTrendOption" height="236px" />
              <div v-else class="security-log-empty">暂无登录趋势数据</div>
            </div>
            <div class="security-side">
              <div class="security-rate">
                <div>
                  <span>月度登录成功率</span>
                  <strong>{{ formatPercent(securityData?.monthLoginSuccessRate) }}%</strong>
                </div>
                <!-- AntDV 的 percent 是 0-100（Arco 是 0-1）；显隐文本用 show-info（Arco 的 show-text 在 AntDV 里不存在，会静默失效） -->
                <SpAProgress :percent="numberOf(securityData?.monthLoginSuccessRate)" :show-info="false" size="small" />
              </div>
              <div class="security-metrics">
                <div v-for="metric in securityMetrics" :key="metric.label">
                  <span>{{ metric.label }}</span>
                  <strong>{{ metric.value.toLocaleString() }}</strong>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </SpASpin>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref, type Ref } from 'vue';
  import { useRouter } from 'vue-router';
  import { message as Message } from 'antdv-next';
  import { SpChart, useLoading } from '@sparkzxl/ui-components';
  import { useUserStore } from '@/store';
  import appSettings from '@/config/setting.config';
  import { appName } from '@/config/app-name';
  import usePermission from '@/hooks/permission';
  import { timeFix, welcome } from '@/utils/util';
  import {
    workspaceAuthAccess,
    workspaceOrganization,
    workspaceOverview,
    workspaceSecurity,
    workspaceWorkOrder,
    type AuthAccessStats,
    type OrganizationStats,
    type SecurityStats,
    type WorkOrderStats,
    type WorkspaceOverviewStats,
  } from '@/api/workspace';

  const { loading, setLoading } = useLoading(true);
  const userStore = useUserStore();
  const router = useRouter();
  const permission = usePermission();
  const overviewData = ref<WorkspaceOverviewStats>();
  const authAccessData = ref<AuthAccessStats>();
  const securityData = ref<SecurityStats>();
  const organizationData = ref<OrganizationStats>();
  const workOrderData = ref<WorkOrderStats>();

  const userName = computed(() => userStore.name || userStore.nickname || userStore.username || '管理员');
  const userTypeName = computed(() => userStore.userTypeName?.trim());
  const userInitial = computed(() => userName.value.slice(0, 1).toUpperCase());
  const heroGreeting = computed(() => `${timeFix()}，${userName.value}，${welcome()}`);
  const numberOf = (value?: number) => Number(value || 0);
  const formatPercent = (value?: number) =>
    numberOf(value)
      .toFixed(2)
      .replace(/\.?0+$/, '');

  const loginTrendData = computed(() => (securityData.value?.monthLoginTrend || []).slice(-7));
  const loginTrendOption = computed(() => {
    const numberFormatter = new Intl.NumberFormat('zh-CN');
    return {
      grid: { left: 44, right: 16, top: 36, bottom: 28 },
      tooltip: {
        trigger: 'axis',
        valueFormatter: (value: number) => numberFormatter.format(Number(value || 0)),
      },
      legend: { data: ['登录成功', '登录失败'], right: 0, top: 0, itemWidth: 12, itemHeight: 8 },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: loginTrendData.value.map((item) => item.date.slice(5)),
      },
      yAxis: { type: 'value', minInterval: 1, axisLabel: { formatter: (value: number) => numberFormatter.format(value) } },
      series: [
        {
          name: '登录成功',
          type: 'line',
          smooth: true,
          showSymbol: true,
          data: loginTrendData.value.map((item) => item.successCount),
          lineStyle: { width: 2 },
          areaStyle: { opacity: 0.12 },
        },
        {
          name: '登录失败',
          type: 'line',
          smooth: true,
          showSymbol: true,
          data: loginTrendData.value.map((item) => item.failedCount),
          // 失败趋势使用危险色，和成功趋势形成明确对比（反馈 #8）。
          lineStyle: { width: 2, color: '#ff4d4f' },
          itemStyle: { color: '#ff4d4f' },
        },
      ],
    };
  });

  const canAccessRoute = (routeName: string) => {
    const route = router.getRoutes().find((target) => target.name === routeName);
    return route ? permission.accessRouter(route) : false;
  };

  const resourceAction = computed(() =>
    canAccessRoute(appSettings.workspace.resourceAction.routeName) ? appSettings.workspace.resourceAction : undefined,
  );

  const overviewMetrics = computed(() =>
    [
      {
        label: '用户',
        value: numberOf(overviewData.value?.userCount ?? organizationData.value?.userCount),
        unit: '人',
        icon: 'icon-user',
        routeName: 'UserManagement',
      },
      {
        label: '组织',
        value: numberOf(overviewData.value?.organizationCount ?? organizationData.value?.organizationCount),
        unit: '个',
        icon: 'icon-organization-management',
        routeName: 'OrganizationList',
      },
      {
        label: '应用',
        value: numberOf(overviewData.value?.applicationCount ?? authAccessData.value?.applicationCount),
        unit: '个',
        icon: 'icon-application-management',
        routeName: 'ApplicationManagement',
      },
      {
        label: '角色',
        value: numberOf(overviewData.value?.roleCount ?? organizationData.value?.roleCount),
        unit: '个',
        icon: 'icon-authority-management',
        routeName: 'RoleManagement',
      },
    ].filter((item) => canAccessRoute(item.routeName)),
  );

  const securityMetrics = computed(() => [
    { label: '今日登录', value: numberOf(securityData.value?.todayLoginCount) },
    { label: '失败登录', value: numberOf(securityData.value?.monthFailedLoginCount) },
    { label: 'MFA 用户', value: numberOf(securityData.value?.userMfaCount) },
    { label: '风险拦截', value: numberOf(securityData.value?.passwordBlockCount) },
  ]);

  const featureItems = [
    { title: '统一身份认证', description: 'OAuth 2.0、OIDC、SSO 与会话策略', icon: 'icon-authorization' },
    { title: '用户与组织', description: '用户、组织、角色、岗位与菜单权限', icon: 'icon-user' },
    { title: '应用与安全', description: '应用接入、Scope、身份源与风险治理', icon: 'icon-application-management' },
    { title: '审计与运维', description: '登录日志、操作审计、Flow 与平台配置', icon: 'icon-log' },
  ];

  const accountDetails = computed(() => [
    { label: '用户名', value: userStore.username || '-' },
    { label: '用户类型', value: userTypeName.value || '-' },
    { label: '当前租户', value: userStore.tenantId || '-' },
    { label: '邮箱', value: userStore.email || '-' },
    { label: '手机号', value: userStore.phoneNumber || '-' },
  ]);

  function assignResult<T>(result: PromiseSettledResult<T>, target: Ref<T | undefined>) {
    if (result.status === 'fulfilled') {
      target.value = result.value;
    }
  }

  const fetchData = async () => {
    setLoading(true);
    const results = await Promise.allSettled([
      workspaceOverview(),
      workspaceAuthAccess(),
      workspaceSecurity(),
      workspaceOrganization(),
      workspaceWorkOrder(),
    ]);

    assignResult(results[0], overviewData);
    assignResult(results[1], authAccessData);
    assignResult(results[2], securityData);
    assignResult(results[3], organizationData);
    assignResult(results[4], workOrderData);

    if (results.some((result) => result.status === 'rejected')) {
      Message.warning('部分首页模块加载失败，请刷新重试');
    }
    setLoading(false);
  };

  const jumpRoute = (name: string) => {
    router.push({ name });
  };

  onMounted(fetchData);
</script>

<style lang="less" scoped>
  .workspace-container {
    width: 100%;
    min-height: calc(100vh - 20vh);
    box-sizing: border-box;
    background: transparent;
  }

  .home-layout {
    display: grid;
    gap: 8px;
    grid-template-areas:
      'overview account'
      'resource status'
      'security security';
    grid-template-columns: minmax(0, 1fr) minmax(300px, 340px);
  }

  .overview-panel {
    display: flex;
    grid-area: overview;
  }

  .resource-panel {
    display: flex;
    flex-direction: column;
    grid-area: resource;
  }

  .welcome-overview {
    flex: 1;
  }

  .account-panel {
    grid-area: account;
  }

  .status-panel {
    grid-area: status;
  }

  .security-summary-panel {
    grid-area: security;
  }

  .surface {
    min-width: 0;
    padding: 20px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 10px;
    background: var(--sp-color-surface-container);
    box-shadow: 0 2px 8px rgba(34, 60, 104, 0.04);
  }

  .surface-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 18px;
  }

  .heading-title {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: 10px;
  }

  .heading-title > div {
    display: grid;
    min-width: 0;
    gap: 4px;
  }

  .heading-title h2 {
    margin: 0;
    color: var(--sp-color-text-primary);
    font-size: 20px;
    font-weight: 650;
    line-height: 1.3;
  }

  .heading-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    border-radius: 10px;
    background: rgb(var(--sp-primary-rgb-1));
    color: rgb(var(--sp-primary-rgb-6));
    font-size: 20px;
  }

  .heading-subtitle {
    margin: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 1.4;
  }

  .welcome-overview {
    overflow: hidden;
    border-radius: 8px;
    background: var(--sp-color-surface-container);
    box-shadow: 0 2px 10px rgba(29, 33, 41, 0.06);
  }

  .welcome-hero {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    overflow: hidden;
    min-height: 166px;
    padding: 36px 40px;
    color: #fff;
    background-color: #041027;
    background-image:
      linear-gradient(180deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0) 44%),
      radial-gradient(70% 116% at 90% 0%, rgba(56, 189, 248, 0.4) 0%, rgba(56, 189, 248, 0) 62%),
      radial-gradient(48% 76% at 86% 112%, rgba(59, 130, 246, 0.28) 0%, rgba(59, 130, 246, 0) 66%),
      radial-gradient(64% 106% at 2% 104%, rgba(45, 212, 191, 0.24) 0%, rgba(45, 212, 191, 0) 58%),
      radial-gradient(130% 150% at 50% 140%, rgba(2, 10, 30, 0.42) 0%, rgba(2, 10, 30, 0) 62%),
      linear-gradient(112deg, #041027 0%, #062a55 38%, #0a4a8c 70%, #04182f 100%);
    isolation: isolate;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16);
  }

  /* 细网格与颗粒噪点：压住大面积渐变的过渡带 */
  .welcome-hero::before {
    position: absolute;
    z-index: 1;
    inset: 0;
    background-image:
      linear-gradient(rgba(255, 255, 255, 0.07) 1px, rgba(255, 255, 255, 0) 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.07) 1px, rgba(255, 255, 255, 0) 1px),
      url('data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="180" height="180"%3E%3Cfilter id="n"%3E%3CfeTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/%3E%3C/filter%3E%3Crect width="180" height="180" filter="url(%23n)" opacity="0.4"/%3E%3C/svg%3E');
    background-size:
      44px 44px,
      44px 44px,
      180px 180px;
    content: '';
    opacity: 0.85;
    pointer-events: none;
    -webkit-mask-image: radial-gradient(140% 132% at 20% 24%, #000 10%, rgba(0, 0, 0, 0.4) 60%, rgba(0, 0, 0, 0) 92%);
    mask-image: radial-gradient(140% 132% at 20% 24%, #000 10%, rgba(0, 0, 0, 0.4) 60%, rgba(0, 0, 0, 0) 92%);
  }

  /* 缓慢漂移的极光光带 */
  .welcome-hero::after {
    position: absolute;
    z-index: 0;
    top: -40%;
    right: -12%;
    width: 62%;
    height: 190%;
    border-radius: 50%;
    background: radial-gradient(closest-side, rgba(96, 165, 250, 0.44) 0%, rgba(96, 165, 250, 0) 70%);
    content: '';
    filter: blur(38px);
    mix-blend-mode: screen;
    opacity: 0.66;
    pointer-events: none;
  }

  /* 右侧同心环：呼应身份与信号传播 */
  .hero-orbit {
    position: absolute;
    z-index: 1;
    top: 50%;
    right: -120px;
    width: 420px;
    height: 420px;
    border-radius: 50%;
    background:
      radial-gradient(closest-side, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0) 72%),
      repeating-radial-gradient(closest-side, rgba(255, 255, 255, 0.16) 0 1px, rgba(255, 255, 255, 0) 1px 42px);
    pointer-events: none;
    transform: translateY(-50%);
    -webkit-mask-image: radial-gradient(closest-side, #000 30%, rgba(0, 0, 0, 0.5) 62%, rgba(0, 0, 0, 0) 82%);
    mask-image: radial-gradient(closest-side, #000 30%, rgba(0, 0, 0, 0.5) 62%, rgba(0, 0, 0, 0) 82%);
  }

  .hero-copy {
    position: relative;
    z-index: 2;
    min-width: 0;
  }

  .welcome-text {
    display: inline-flex;
    align-items: center;
    padding: 4px 14px;
    border: 1px solid rgba(125, 211, 252, 0.42);
    border-radius: 20px;
    background: rgba(56, 189, 248, 0.16);
    color: #7dd3fc;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.5;
  }

  .hero-title {
    margin-top: 14px;
    color: #fff;
    font-size: 30px;
    font-weight: 700;
    line-height: 1.3;
  }

  .hero-desc {
    max-width: 760px;
    margin-top: 16px;
    color: rgba(191, 219, 254, 0.85);
    font-size: 15px;
    line-height: 1.8;
  }

  .hero-actions {
    position: relative;
    z-index: 2;
    display: flex;
    flex-shrink: 0;
    gap: 12px;
    margin-left: 32px;
  }

  @media (prefers-reduced-motion: no-preference) {
    .welcome-hero::after {
      animation: hero-aurora 26s ease-in-out infinite;
    }
  }

  @keyframes hero-aurora {
    0% {
      opacity: 0.55;
      transform: translate3d(-3%, -2%, 0) scale(1.02);
    }

    50% {
      opacity: 0.8;
      transform: translate3d(4%, 3%, 0) scale(1.12);
    }

    100% {
      opacity: 0.55;
      transform: translate3d(-3%, -2%, 0) scale(1.02);
    }
  }

  .hero-primary-btn,
  .hero-secondary-btn {
    height: 36px;
    border-radius: 4px;
  }

  .hero-secondary-btn {
    color: rgb(var(--sp-primary-rgb-6));
    border: none;
    background: #fff;
  }

  /*
   * 用更高权重锁住 hero 内白底按钮的三种交互态，避免被 AntDV 默认 hover 样式覆盖。
   */
  .hero-actions .hero-secondary-btn:hover {
    color: rgb(var(--sp-primary-rgb-6));
    background: #fff;
    box-shadow: 0 6px 18px rgba(2, 10, 30, 0.32);
    transform: translateY(-1px);
  }

  .hero-actions .hero-secondary-btn:focus-visible {
    color: rgb(var(--sp-primary-rgb-6));
    background: #fff;
    box-shadow: 0 0 0 3px rgba(125, 211, 252, 0.55);
  }

  .hero-actions .hero-secondary-btn:active {
    color: rgb(var(--sp-primary-rgb-6));
    background: rgba(255, 255, 255, 0.88);
    box-shadow: 0 2px 8px rgba(2, 10, 30, 0.28);
    transform: translateY(0);
  }

  .hero-actions .hero-primary-btn:hover {
    box-shadow: 0 6px 18px rgba(2, 10, 30, 0.32);
    transform: translateY(-1px);
  }

  .hero-actions .hero-primary-btn:active {
    transform: translateY(0);
  }

  .overview-grid {
    display: grid;
    gap: 16px;
    padding: 16px;
    border-top: 0;
    border-radius: 0 0 10px 10px;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .overview-item {
    display: flex;
    align-items: center;
    width: 100%;
    min-width: 0;
    min-height: 96px;
    padding: 18px;
    border: 0;
    border-right: 1px solid var(--sp-color-border-default);
    background: var(--sp-color-surface-container);
    cursor: pointer;
    text-align: left;
    transition: background-color 0.2s ease;
  }

  .overview-item:hover {
    background: var(--sp-color-fill-subtle);
  }

  .overview-item:last-child {
    border-right: 0;
  }

  .overview-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    margin-right: 12px;
    flex: 0 0 auto;
    border-radius: 50%;
    background: rgb(var(--sp-primary-rgb-1));
    color: rgb(var(--sp-primary-rgb-6));
  }

  .overview-copy {
    display: grid;
    min-width: 0;
    gap: 6px;
  }

  .overview-label {
    color: var(--sp-color-text-secondary);
    font-size: 13px;
  }

  .overview-copy strong {
    color: var(--sp-color-text-primary);
    font-size: 24px;
    font-weight: 700;
    line-height: 1;
  }

  .overview-copy small {
    margin-left: 4px;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
    font-weight: 500;
  }

  .account-panel,
  .status-panel {
    padding: 20px;
  }

  .account-panel {
    display: flex;
    flex-direction: column;
    align-self: stretch;
    justify-content: center;
  }

  .account-topline {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-bottom: 20px;
    border-bottom: 1px solid var(--sp-color-border-default);
  }

  .account-avatar {
    flex: 0 0 auto;
    background: rgb(var(--sp-primary-rgb-6));
    color: #ffffff;
    font-size: 20px;
  }

  .account-copy {
    display: grid;
    min-width: 0;
    gap: 5px;
  }

  .account-copy strong {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 17px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .account-copy span {
    overflow: hidden;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .account-action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    margin-left: auto;
    flex: 0 0 auto;
    border: 0;
    border-radius: 50%;
    background: var(--sp-color-fill-selected);
    color: var(--sp-color-text-secondary);
    cursor: pointer;
  }

  .account-details {
    display: grid;
    gap: 8px;
    margin-top: 15px;
  }

  .account-details div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 12px;
    border-radius: 4px;
    background: var(--sp-color-fill-subtle);
  }

  .account-details span {
    flex: 0 0 auto;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .account-details strong {
    overflow: hidden;
    min-width: 0;
    color: var(--sp-color-text-primary);
    font-size: 13px;
    font-weight: 500;
    text-align: right;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .status-good {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--sp-success-6);
    font-size: 12px;
  }

  .status-good i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--sp-success-6);
  }

  .status-highlight {
    padding: 18px;
    border-radius: 8px;
    background: var(--sp-color-fill-subtle);
  }

  .status-highlight-title {
    color: var(--sp-color-text-secondary);
    font-size: 13px;
  }

  .status-highlight strong {
    display: block;
    margin-top: 12px;
    color: var(--sp-color-text-primary);
    font-size: 22px;
  }

  .status-highlight span {
    display: block;
    margin-top: 8px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .status-list {
    display: grid;
    gap: 12px;
    margin-top: 18px;
  }

  .status-list div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
  }

  .status-list strong {
    color: var(--sp-color-text-primary);
    font-size: 16px;
  }

  .resource-heading {
    margin-bottom: 14px;
  }

  .resource-intro {
    margin: 0 0 14px;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
    line-height: 1.8;
  }

  .feature-grid {
    display: grid;
    flex: 1;
    align-content: center;
    gap: 14px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .feature-card {
    display: flex;
    align-items: center;
    min-width: 0;
    min-height: 68px;
    gap: 12px;
    padding: 14px 16px;
    border-radius: 8px;
    background: var(--sp-color-fill-subtle);
  }

  .feature-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    flex: 0 0 auto;
    border-radius: 8px;
    background: rgb(var(--sp-primary-rgb-1));
    color: rgb(var(--sp-primary-rgb-6));
  }

  .feature-copy {
    display: grid;
    min-width: 0;
    gap: 4px;
  }

  .feature-title {
    color: var(--sp-color-text-primary);
    font-size: 14px;
    font-weight: 600;
  }

  .feature-desc {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 1.5;
  }

  .security-layout {
    display: grid;
    align-items: center;
    gap: 24px;
    grid-template-columns: minmax(0, 1fr) minmax(280px, 420px);
  }

  .security-logs {
    min-width: 0;
  }

  .security-logs-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .security-logs-heading > span {
    color: var(--sp-color-text-primary);
    font-size: 14px;
    font-weight: 600;
  }

  .security-log-timeline {
    width: 100%;
    min-width: 0;
  }

  .security-trend {
    width: 100%;
    min-width: 0;
    min-height: 236px;
  }

  .security-log-empty {
    padding: 16px;
    border: 1px dashed var(--sp-color-border-default);
    border-radius: 8px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    text-align: center;
  }

  .security-side {
    display: grid;
    min-width: 0;
    gap: 12px;
  }

  .security-rate {
    padding: 16px;
    border-radius: 8px;
    background: var(--sp-color-fill-subtle);
  }

  .security-rate > div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    color: var(--sp-color-text-secondary);
    font-size: 13px;
  }

  .security-rate strong {
    color: var(--sp-success-6);
    font-size: 22px;
  }

  .security-metrics {
    display: grid;
    gap: 1px;
    overflow: hidden;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 8px;
    background: var(--sp-color-border-default);
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .security-metrics div {
    display: grid;
    gap: 6px;
    padding: 14px 12px;
    background: var(--sp-color-surface-container);
  }

  .security-metrics span {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .security-metrics strong {
    color: var(--sp-color-text-primary);
    font-size: 18px;
  }

  @media (max-width: 1280px) {
    .welcome-hero {
      align-items: flex-start;
      flex-direction: column;
    }

    .hero-actions {
      margin-top: 24px;
      margin-left: 0;
    }
  }

  @media (max-width: 960px) {
    .hero-orbit {
      right: -220px;
      opacity: 0.7;
    }

    .home-layout {
      grid-template-areas:
        'overview'
        'account'
        'resource'
        'status'
        'security';
      grid-template-columns: minmax(0, 1fr);
    }

    .overview-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .security-layout {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (max-width: 720px) {
    .surface {
      padding: 16px;
    }

    .welcome-hero {
      padding: 28px 24px;
    }

    .hero-orbit {
      display: none;
    }

    .hero-title {
      font-size: 24px;
    }

    .hero-actions {
      flex-wrap: wrap;
    }
  }

  @media (max-width: 480px) {
    .overview-grid,
    .feature-grid {
      grid-template-columns: minmax(0, 1fr);
    }

    .heading-title h2 {
      font-size: 18px;
    }
  }
</style>

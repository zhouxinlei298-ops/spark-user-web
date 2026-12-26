<template>
  <div class="workspace-container">
    <SpASpin :spinning="Boolean(loading)" style="width: 100%">
      <div class="home-layout">
        <section class="overview-panel">
          <div class="welcome-overview">
            <div class="welcome-hero">
              <span class="hero-grid" aria-hidden="true"></span>
              <span class="hero-glow" aria-hidden="true"></span>
              <span class="hero-orbit" aria-hidden="true"></span>
              <div class="hero-copy">
                <h1 class="hero-title">{{ heroGreeting }}</h1>
                <p class="hero-desc">为多租户、多应用提供统一的身份认证与访问管理。</p>
                <div class="hero-actions">
                  <SpAButton v-if="resourceAction" class="hero-primary-btn" @click="jumpRoute(resourceAction.routeName)">
                    <template #icon><SpIcon type="iconfont" :icon="resourceAction.icon" :size="16" /></template>
                    {{ resourceAction.label }}
                  </SpAButton>
                  <SpAButton
                    v-if="canAccessRoute('LoginLogManagement')"
                    class="hero-secondary-btn"
                    @click="jumpRoute('LoginLogManagement')"
                  >
                    <template #icon><SpIcon type="iconfont" icon="icon-log" :size="16" /></template>
                    登录日志
                  </SpAButton>
                </div>
              </div>
              <span v-if="fetchedAt" class="hero-fetched">统计取于 {{ fetchedTime }}</span>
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

        <section v-if="canReadAuthEvents || canReadSecrets" class="surface security-summary-panel">
          <div class="surface-heading">
            <div class="heading-title">
              <span class="heading-icon"><SpIcon name="icon-safe" /></span>
              <div>
                <h2>认证与安全</h2>
                <p class="heading-subtitle">应用与客户端的授权活动和密钥状态</p>
              </div>
            </div>
            <span v-if="secretStatus" class="status-flag" :class="'status-flag--' + secretStatus.tone">
              <i></i>{{ secretStatus.text }}
            </span>
          </div>
          <div class="security-layout" :class="{ 'is-single': !canReadAuthEvents }">
            <div v-if="canReadAuthEvents" class="security-logs">
              <div class="security-logs-heading">
                <span>今日授权事件</span>
                <SpATypographyLink @click="jumpRoute('IamObservabilityEventAudit')">查看全部</SpATypographyLink>
              </div>
              <SpChart v-if="eventChartOption" class="security-trend" :options="eventChartOption" height="236px" />
              <div v-else-if="authSecurityState === 'ready'" class="security-log-empty">今天还没有授权事件。</div>
              <div v-else-if="authSecurityState === 'failed'" class="security-log-empty">授权事件暂时取不到。</div>
              <div v-else class="security-log-empty">正在读取授权事件…</div>
            </div>
            <div class="security-side">
              <div v-if="canReadSecrets" class="security-rate">
                <div class="security-rate__head">
                  <span>客户端密钥</span>
                  <strong>{{ secretSummaryText }}</strong>
                </div>
                <div v-if="secretSegments.length" class="secret-bar" aria-hidden="true">
                  <span
                    v-for="segment in secretSegments"
                    :key="segment.key"
                    :class="'secret-bar__' + segment.key"
                    :style="{ flexBasis: segment.percent + '%' }"
                  ></span>
                </div>
                <div class="secret-legend">
                  <span v-for="bucket in secretBuckets" :key="bucket.key">
                    <i class="secret-dot" :class="'secret-dot--' + bucket.key" aria-hidden="true"></i>{{ bucket.label }}
                    {{ authSecurityState === 'ready' ? bucket.count : '—' }}
                  </span>
                </div>
              </div>
              <div v-if="securityMetrics.length" class="security-metrics">
                <div v-for="metric in securityMetrics" :key="metric.key">
                  <span>{{ metric.label }}</span>
                  <strong>{{ metric.value }}</strong>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section v-if="nowReadings.length" class="surface now-panel" aria-labelledby="now-title">
          <div class="surface-heading">
            <div class="heading-title">
              <span class="heading-icon"><SpIcon type="iconfont" icon="icon-daily-management" :size="20" /></span>
              <div>
                <h2 id="now-title">现在的情况</h2>
                <p class="heading-subtitle">今日与本月登录概况</p>
              </div>
            </div>
            <span v-if="fetchedAt" class="now-fetched">统计取于 {{ fetchedTime }}</span>
          </div>
          <ul class="now-list">
            <li v-for="item in nowReadings" :key="item.key">
              <button type="button" class="now-item" @click="jumpRoute(item.routeName)">
                <span class="now-label">{{ item.label }}</span>
                <span class="now-value">
                  <span class="now-number">{{ item.value }}</span>
                  <span v-if="item.unit" class="now-unit">{{ item.unit }}</span>
                </span>
                <span class="now-note">{{ item.note }}</span>
                <svg
                  v-if="item.trend"
                  class="now-spark"
                  :viewBox="'0 0 ' + SPARK_WIDTH + ' ' + SPARK_HEIGHT"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <polyline
                    :points="sparkPoints(item.trend)"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linejoin="round"
                    stroke-linecap="round"
                    vector-effect="non-scaling-stroke"
                  />
                </svg>
              </button>
            </li>
          </ul>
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
  import type { AuthSecurityStats } from '@/types/api';
  import { useUserStore } from '@/store';
  import appSettings from '@/config/setting.config';
  import usePermission from '@/hooks/permission';
  import { timeFix } from '@/utils/util';
  import {
    workspaceAuthAccess,
    workspaceAuthSecurity,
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
  const fetchedAt = ref<Date>();
  const fetchedTime = computed(() =>
    fetchedAt.value ? fetchedAt.value.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }) : '',
  );

  const userName = computed(() => userStore.name || userStore.nickname || userStore.username || '管理员');
  const userTypeName = computed(() => userStore.userTypeName?.trim());
  const userInitial = computed(() => userName.value.slice(0, 1).toUpperCase());
  const heroGreeting = computed(() => `${timeFix()}，${userName.value}`);
  const numberOf = (value?: number) => Number(value || 0);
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
      await Message.warning('部分首页模块加载失败，请刷新重试');
    }
    if (results.some((result) => result.status === 'fulfilled')) {
      fetchedAt.value = new Date();
    }

    setLoading(false);
  };

  interface NowReading {
    key: string;
    label: string;
    value: string;
    unit?: string;
    note: string;
    trend?: number[];
    routeName: string;
  }

  /** 迷你走势线的画布尺寸（viewBox 坐标）。 */
  const SPARK_WIDTH = 96;
  const SPARK_HEIGHT = 28;
  const nowFormat = new Intl.NumberFormat('zh-CN');
  /** 后端把长整数序列化成字符串下发，次数类字段到手是字符串；先转成数再格式化。 */
  type Numeric = number | string | null | undefined;
  const toCount = (value: Numeric): number | undefined => {
    if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };
  /** 没有取到的数显示为「—」，不回退成 0。 */
  const formatNow = (value: Numeric) => {
    const parsed = toCount(value);
    return parsed === undefined ? '—' : nowFormat.format(parsed);
  };
  const formatNowRate = (value: Numeric) => {
    const parsed = toCount(value);
    return parsed === undefined ? '—' : parsed.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
  };

  /** 现在的情况：今日与本月的登录概况。接口没有上期数据，不做环比。 */
  const nowReadings = computed<NowReading[]>(() => {
    const data = securityData.value;
    const pending = Boolean(loading.value);
    const monthTotal = toCount(data?.monthLoginCount) ?? 0;
    const monthSuccess = toCount(data?.monthSuccessLoginCount) ?? 0;
    const monthFailed = toCount(data?.monthFailedLoginCount) ?? 0;
    const hasLogin = monthTotal > 0;
    const trend = pending || !data?.monthLoginTrend?.length ? undefined : data.monthLoginTrend.map((item) => toCount(item.totalCount) ?? 0);
    // 成功率的数值与备注：读取中、本月无登录、正常三种情况分别给出。
    const rateValue = () => {
      if (pending) return '…';
      if (!hasLogin) return '—';
      return formatNowRate(data?.monthLoginSuccessRate);
    };
    const rateNote = () => {
      if (pending) return '';
      if (!hasLogin) return '本月还没有登录';
      return `${formatNow(monthSuccess)} / ${formatNow(monthTotal)} 次`;
    };
    const items: NowReading[] = [];
    if (canAccessRoute('LoginLogManagement')) {
      items.push(
        {
          key: 'today',
          label: '今日登录',
          value: pending ? '…' : formatNow(data?.todayLoginCount),
          unit: '次',
          note: pending ? '' : `本月累计 ${formatNow(monthTotal)} 次`,
          trend,
          routeName: 'LoginLogManagement',
        },
        {
          key: 'rate',
          label: '本月登录成功率',
          value: rateValue(),
          unit: pending || !hasLogin ? undefined : '%',
          note: rateNote(),
          routeName: 'LoginLogManagement',
        },
      );
      if (!pending && hasLogin) {
        items.push({
          key: 'failed',
          label: '本月登录失败',
          value: formatNow(monthFailed),
          unit: '次',
          note: '查看登录日志',
          routeName: 'LoginLogManagement',
        });
      }
    }
    if (canAccessRoute('PasswordBlockManagement')) {
      items.push({
        key: 'password-block',
        label: '密码拦截记录',
        value: pending ? '…' : formatNow(data?.passwordBlockCount),
        unit: '条',
        note: '查看拦截记录',
        routeName: 'PasswordBlockManagement',
      });
    }
    return items;
  });

  /** 把一串数归一化成走势线的坐标点；全部相等时画一条平线。 */
  const sparkPoints = (values: number[]) => {
    const max = Math.max(...values);
    const min = Math.min(...values);
    const span = max - min;
    return values
      .map((value, index) => {
        const x = values.length > 1 ? (index / (values.length - 1)) * SPARK_WIDTH : SPARK_WIDTH / 2;
        const y = span > 0 ? SPARK_HEIGHT - 2 - ((value - min) / span) * (SPARK_HEIGHT - 4) : SPARK_HEIGHT / 2;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const jumpRoute = (name: string) => {
    router.push({ name });
  };

  type EventCountKey =
    | 'todayAuthorizationCount'
    | 'todayTokenIssuedCount'
    | 'todayTokenRefreshedCount'
    | 'todayTokenRevokedCount'
    | 'todayRefreshTokenReplayCount'
    | 'todayVerificationFailureCount'
    | 'todayClientAuthenticationFailureCount';

  /** 授权事件类型，顺序即图表顺序；risk 的三类之和即安全事件。key 对应后端统计结果的字段。 */
  const AUTH_EVENT_TYPES: Array<{ key: EventCountKey; label: string; risk: boolean }> = [
    { key: 'todayAuthorizationCount', label: '授权请求', risk: false },
    { key: 'todayTokenIssuedCount', label: '令牌签发', risk: false },
    { key: 'todayTokenRefreshedCount', label: '令牌刷新', risk: false },
    { key: 'todayTokenRevokedCount', label: '令牌撤销', risk: false },
    { key: 'todayRefreshTokenReplayCount', label: '刷新令牌重放', risk: true },
    { key: 'todayVerificationFailureCount', label: '附加验证失败', risk: true },
    { key: 'todayClientAuthenticationFailureCount', label: '客户端认证失败', risk: true },
  ];

  type LoadState = 'loading' | 'ready' | 'failed';

  interface SecretBucket {
    key: 'valid' | 'soon' | 'expired';
    label: string;
    count: number;
  }

  const authSecurityData = ref<AuthSecurityStats>();
  const authSecurityState = ref<LoadState>('loading');

  const canReadAuthEvents = computed(() => canAccessRoute('IamObservabilityEventAudit'));
  const canReadSecrets = computed(() => canAccessRoute('ApplicationManagement'));

  /** 今日授权事件与密钥状态由后端一次统计返回；两类页面都没有权限时不请求。 */
  const loadAuthSecurity = async () => {
    if (!canReadAuthEvents.value && !canReadSecrets.value) {
      authSecurityState.value = 'ready';
      return;
    }
    authSecurityState.value = 'loading';
    try {
      authSecurityData.value = await workspaceAuthSecurity();
      authSecurityState.value = 'ready';
    } catch {
      authSecurityState.value = 'failed';
    }
  };

  const countOf = (key: keyof AuthSecurityStats) => Number(authSecurityData.value?.[key]) || 0;

  /** 今日授权事件按类型；图表画在画布上，颜色从当前主题的令牌里取实际值。 */
  const eventChartOption = computed(() => {
    const rows = AUTH_EVENT_TYPES.map((item) => ({ ...item, count: countOf(item.key) })).filter((item) => item.count > 0);
    if (!rows.length) return null;
    const style = getComputedStyle(document.querySelector('.security-summary-panel') ?? document.documentElement);
    const color = (name: string) => style.getPropertyValue(name).trim();
    return {
      grid: { left: 8, right: 36, top: 8, bottom: 8, containLabel: true },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (value: number) => `${formatNow(value)} 次` },
      xAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: color('--sp-chart-axis') },
        splitLine: { lineStyle: { color: color('--sp-chart-grid') } },
      },
      yAxis: {
        type: 'category',
        data: rows.map((item) => item.label),
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: { color: color('--sp-color-text-secondary') },
      },
      series: [
        {
          type: 'bar',
          barWidth: 14,
          data: rows.map((item) => ({ value: item.count, itemStyle: { color: color(item.risk ? '--sp-danger-6' : '--sp-primary-6') } })),
          label: { show: true, position: 'right', color: color('--sp-color-text-primary') },
        },
      ],
    };
  });

  /** 生效中的密钥按后端给的三档拆开；「有效」= 生效中 − 临近到期 − 已过期。 */
  const secretBuckets = computed<SecretBucket[]>(() => {
    const soon = countOf('expiringClientSecretCount');
    const expired = countOf('expiredClientSecretCount');
    const valid = Math.max(countOf('activeClientSecretCount') - soon - expired, 0);
    return [
      { key: 'valid', label: '有效', count: valid },
      { key: 'soon', label: '30 天内到期', count: soon },
      { key: 'expired', label: '已过期', count: expired },
    ];
  });
  const secretSegments = computed(() => {
    const active = countOf('activeClientSecretCount');
    if (!active) return [];
    return secretBuckets.value
      .filter((bucket) => bucket.count > 0)
      .map((bucket) => ({ ...bucket, percent: (bucket.count / active) * 100 }));
  });
  const secretSummaryText = computed(() => {
    if (authSecurityState.value === 'loading') return '读取中…';
    if (authSecurityState.value === 'failed') return '暂时取不到';
    if (!countOf('activeClientSecretCount')) return '还没有';
    return `有效 ${formatNow(secretBuckets.value[0].count)} 把`;
  });
  /** 右上角的状态标签只陈述密钥事实，取不到或没有密钥时不下结论。 */
  const secretStatus = computed(() => {
    if (authSecurityState.value !== 'ready' || !countOf('activeClientSecretCount')) return undefined;
    const [valid, soon, expired] = secretBuckets.value;
    if (expired.count > 0) return { tone: 'bad', text: `${formatNow(expired.count)} 把密钥已过期` };
    if (soon.count > 0) return { tone: 'warn', text: `${formatNow(soon.count)} 把密钥 30 天内到期` };
    return valid.count > 0 ? { tone: 'good', text: '密钥都有效' } : undefined;
  });

  /** 四格放今日的授权活动；安全事件合计由后端给出。 */
  const securityMetrics = computed(() => {
    if (!canReadAuthEvents.value) return [];
    const text = (key: EventCountKey | 'todaySecurityEventCount') => (authSecurityData.value ? formatNow(countOf(key)) : '—');
    return [
      { key: 'authorization', label: '今日授权请求', value: text('todayAuthorizationCount') },
      { key: 'issued', label: '今日令牌签发', value: text('todayTokenIssuedCount') },
      { key: 'refreshed', label: '今日令牌刷新', value: text('todayTokenRefreshedCount') },
      { key: 'risk', label: '今日安全事件', value: text('todaySecurityEventCount') },
    ];
  });

  onMounted(() => {
    fetchData();
    loadAuthSecurity();
  });
</script>

<style lang="less" scoped>
  .workspace-container {
    width: 100%;
    box-sizing: border-box;
    background: transparent;
  }

  .home-layout {
    display: grid;
    gap: 8px;
    grid-template-areas:
      'overview account'
      'resource status'
      'security now';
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

  /* 欢迎区 */
  .welcome-hero {
    position: relative;
    display: flex;
    align-items: center;
    isolation: isolate;
    overflow: hidden;
    min-height: 176px;
    padding: var(--sp-size-6) var(--sp-size-8);
    color: #fff;
    background: linear-gradient(108deg, #06182f 0%, #0a3568 52%, #0f5aa8 100%);
  }

  .hero-glow {
    position: absolute;
    z-index: -1;
    inset: -20%;
    background:
      radial-gradient(38% 52% at 84% 18%, rgba(96, 165, 250, 0.42) 0%, rgba(96, 165, 250, 0) 100%),
      radial-gradient(30% 42% at 10% 96%, rgba(45, 212, 191, 0.2) 0%, rgba(45, 212, 191, 0) 100%);
    pointer-events: none;
  }

  .hero-grid {
    position: absolute;
    z-index: -1;
    inset: 0;
    background-image:
      linear-gradient(rgba(255, 255, 255, 0.05) 1px, rgba(255, 255, 255, 0) 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, rgba(255, 255, 255, 0) 1px);
    background-size: 40px 40px;
    mask-image: radial-gradient(120% 140% at 18% 20%, #000 10%, rgba(0, 0, 0, 0.35) 60%, rgba(0, 0, 0, 0) 92%);
    pointer-events: none;
  }

  .hero-copy {
    position: relative;
    z-index: 1;
    min-width: 0;
  }

  .hero-title {
    margin: 0;
    color: #fff;
    font-size: var(--sp-font-size-title-3);
    font-weight: var(--sp-font-weight-600);
    line-height: 1.3;
  }

  .hero-desc {
    margin: var(--sp-size-2) 0 0;
    color: rgba(255, 255, 255, 0.82);
    font-size: var(--sp-font-size-body-3);
    line-height: 1.6;
  }

  .hero-actions {
    position: relative;
    z-index: 1;
    display: flex;
    flex-shrink: 0;
    flex-wrap: wrap;
    margin-top: var(--sp-size-5);
    gap: 12px;
  }

  /* 白底主操作与描边次操作，锁住交互态，避免被 AntDV 默认按钮样式覆盖。 */
  .hero-actions .hero-primary-btn,
  .hero-actions .hero-secondary-btn {
    height: 36px;
    padding: 0 var(--sp-size-4);
    border-color: #fff;
    border-radius: var(--sp-border-radius-base);
    color: var(--sp-color-text-brand);
    background: #fff;
    font-weight: var(--sp-font-weight-500);
  }

  .hero-actions .hero-primary-btn:not(:disabled):hover,
  .hero-actions .hero-secondary-btn:not(:disabled):hover {
    border-color: #fff;
    color: var(--sp-color-text-brand);
    background: #fff;
    box-shadow: 0 8px 20px rgba(2, 10, 30, 0.32);
  }

  .hero-actions .hero-primary-btn:not(:disabled):active,
  .hero-actions .hero-secondary-btn:not(:disabled):active {
    color: var(--sp-color-text-brand);
    background: rgba(255, 255, 255, 0.9);
  }

  .hero-actions .hero-secondary-btn {
    border-color: rgba(255, 255, 255, 0.48);
    color: #fff;
    background: transparent;
  }

  .hero-actions .hero-secondary-btn:not(:disabled):hover {
    border-color: #fff;
    color: #fff;
    background: rgba(255, 255, 255, 0.1);
    box-shadow: none;
  }

  .hero-actions .hero-secondary-btn:not(:disabled):active {
    color: #fff;
    background: rgba(255, 255, 255, 0.18);
  }

  /* 同心环：身份与信号的中心 */
  .hero-orbit {
    position: absolute;
    z-index: 0;
    top: 50%;
    right: 9%;
    width: 300px;
    height: 300px;
    margin-top: -150px;
    border: 1px solid rgba(255, 255, 255, 0.26);
    border-radius: 50%;
    pointer-events: none;
  }

  .hero-orbit::before {
    position: absolute;
    inset: 48px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 50%;
    content: '';
  }

  .hero-orbit::after {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 14px;
    height: 14px;
    margin: -7px 0 0 -7px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 0 0 10px rgba(255, 255, 255, 0.1);
    content: '';
  }

  .hero-fetched {
    position: absolute;
    right: var(--sp-size-6);
    bottom: var(--sp-size-3);
    color: rgba(255, 255, 255, 0.66);
    font-size: var(--sp-font-size-caption);
  }

  @media (prefers-reduced-motion: no-preference) {
    .hero-glow {
      animation: hero-drift 26s ease-in-out infinite alternate;
    }
  }

  @keyframes hero-drift {
    from {
      transform: translate3d(-1.5%, -1%, 0);
    }

    to {
      transform: translate3d(2%, 1.5%, 0);
    }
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
    /* 顶端对齐：左侧没有图时只有一行提示，不应浮到中间。 */
    align-items: start;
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

  .security-rate > .security-rate__head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    color: var(--sp-color-text-secondary);
    font-size: 13px;
  }

  .security-rate strong {
    color: var(--sp-color-text-primary);
    font-size: var(--sp-font-size-title-3);
    font-weight: var(--sp-font-weight-600);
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
    .home-layout {
      grid-template-areas:
        'overview'
        'account'
        'resource'
        'status'
        'security'
        'now';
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

  /* 现在的情况 */
  .now-panel {
    display: flex;
    flex-direction: column;
    grid-area: now;
  }

  .now-fetched {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .now-list {
    display: grid;
    flex: 1;
    margin: 0;
    padding: 0;
    list-style: none;
    grid-auto-rows: 1fr;
  }

  .now-item {
    position: relative;
    display: grid;
    align-content: center;
    width: 100%;
    min-width: 0;
    padding: 10px 0;
    border: 0;
    border-bottom: 1px solid var(--sp-color-border-weak);
    background: transparent;
    cursor: pointer;
    text-align: left;
    column-gap: 12px;
    row-gap: 2px;
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .now-list > li:last-child .now-item {
    border-bottom: 0;
  }

  .now-item:focus-visible {
    outline: 2px solid var(--sp-color-structure-brand);
    outline-offset: 2px;
  }

  .now-label,
  .now-note {
    grid-column: 1 / -1;
  }

  .now-label {
    color: var(--sp-color-text-secondary);
    font-size: var(--sp-font-size-body-3);
  }

  .now-value {
    display: flex;
    align-items: baseline;
    min-width: 0;
    padding-right: 104px;
    gap: 2px;
  }

  .now-number {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: var(--sp-font-size-title-3);
    font-weight: var(--sp-font-weight-600);
    font-variant-numeric: tabular-nums;
    line-height: 1.25;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: color 0.2s ease;
  }

  .now-unit {
    color: var(--sp-color-text-secondary);
    font-size: var(--sp-font-size-body-3);
  }

  .now-note {
    overflow: hidden;
    color: var(--sp-color-text-tertiary);
    font-size: var(--sp-font-size-caption);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .now-spark {
    position: absolute;
    top: 50%;
    right: 0;
    width: 96px;
    height: 28px;
    margin-top: -14px;
    color: var(--sp-link-6);
  }

  @media (hover: hover) and (pointer: fine) {
    .now-item:hover .now-number {
      color: var(--sp-color-text-brand);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .now-number {
      transition: none;
    }
  }

  @media (max-width: 600px) {
    .now-value {
      padding-right: 0;
    }

    .now-spark {
      position: static;
      grid-column: 1 / -1;
      width: 100%;
      margin-top: var(--sp-size-2);
    }
  }

  /* 认证与安全：密钥状态条与状态标签 */
  .security-layout.is-single {
    grid-template-columns: minmax(0, 1fr);
  }

  .status-flag {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--sp-success-6);
    font-size: 12px;
  }

  .status-flag i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }

  .status-flag--warn {
    color: var(--sp-warning-6);
  }

  .status-flag--bad {
    color: var(--sp-danger-6);
  }

  .security-rate > .security-rate__head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    color: var(--sp-color-text-secondary);
    font-size: 13px;
  }

  .security-rate strong {
    color: var(--sp-color-text-primary);
    font-size: var(--sp-font-size-title-3);
    font-weight: var(--sp-font-weight-600);
  }

  .secret-bar {
    display: flex;
    overflow: hidden;
    height: 8px;
    margin-top: var(--sp-size-3);
    border-radius: 4px;
    background: var(--sp-color-fill-selected);
    gap: 2px;
  }

  .secret-bar > span {
    flex-grow: 0;
    flex-shrink: 0;
    border-radius: 2px;
  }

  .secret-bar__valid,
  .secret-dot--valid {
    background: var(--sp-primary-6);
  }

  .secret-bar__soon,
  .secret-dot--soon {
    background: var(--sp-warning-6);
  }

  .secret-bar__expired,
  .secret-dot--expired {
    background: var(--sp-danger-6);
  }

  .secret-legend {
    display: flex;
    flex-wrap: wrap;
    margin-top: var(--sp-size-2);
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    gap: var(--sp-size-2) var(--sp-size-4);
  }

  .secret-legend > span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  .secret-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
  }
</style>

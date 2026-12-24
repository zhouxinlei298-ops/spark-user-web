<template>
  <div class="tenant-settings-overview">
    <div class="section-head">
      <p>选择卡片进入对应的配置页面。</p>
    </div>

    <div class="card-grid">
      <article
        v-for="card in cards"
        :key="card.name"
        class="setting-card"
        :class="{ emphasis: card.emphasis }"
        :style="{ '--accent': card.accent }"
        @click="goTo(card.name)"
      >
        <div class="card-icon" :class="card.iconClass">{{ card.icon }}</div>
        <h3>{{ card.title }}</h3>
        <p>{{ card.desc }}</p>
        <div class="card-footer">
          <span class="status" :class="`status--${card.status.tone}`">{{ card.status.text }}</span>
          <SpAButton type="link" size="small" @click.stop="goTo(card.name)">{{ card.action }}</SpAButton>
        </div>
      </article>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref } from 'vue';
  import { useRouter } from 'vue-router';
  import { listTenantEmailConfigs, listTenantSsoPolicies } from '@/api/tenant';
  import { getTenantLoginPolicy } from '@/api/tenant-login-policy';
  import { getTenantAuthPageProfile } from '@/api/tenant-auth-page';
  import { pageSocialProviderConfigs } from '@/api/social-provider-config';
  import { getSelections } from '@/api/tenant-flow';
  import { page as pageTemplates } from '@/api/template';
  import {
    UNKNOWN_STATUS,
    authPageStatus,
    emailConfigStatus,
    flowSelectionStatus,
    identitySourceStatus,
    loginPolicyStatus,
    ssoPolicyStatus,
    templateStatus,
    type TenantOverviewStatus,
  } from './tenant-overview-status';

  const router = useRouter();

  /**
   * 卡片状态来自各配置页的同一份数据源，逐个独立请求。
   *
   * <p>取不到时保持 {@link UNKNOWN_STATUS}（「—」），不用「已启用」这类结论掩盖请求失败。</p>
   */
  const cardStatuses = ref<Record<string, TenantOverviewStatus>>({});

  const loadCardStatuses = async () => {
    const [email, sso, login, appearance, identitySources, flows, templates] = await Promise.allSettled([
      listTenantEmailConfigs(),
      listTenantSsoPolicies(),
      getTenantLoginPolicy(),
      getTenantAuthPageProfile(),
      pageSocialProviderConfigs({ current: 1, size: 1 }),
      getSelections(),
      pageTemplates({ current: 1, size: 1 }, {}),
    ]);
    const resolved: Record<string, TenantOverviewStatus> = {};
    if (email.status === 'fulfilled') resolved.TenantSettingsEmail = emailConfigStatus(email.value);
    if (sso.status === 'fulfilled') resolved.TenantSettingsSso = ssoPolicyStatus(sso.value);
    if (login.status === 'fulfilled') resolved.TenantSettingsLogin = loginPolicyStatus(login.value);
    if (appearance.status === 'fulfilled') resolved.TenantSettingsAppearance = authPageStatus(appearance.value);
    if (identitySources.status === 'fulfilled') {
      resolved.TenantSettingsIdentitySources = identitySourceStatus(identitySources.value?.total);
    }
    if (flows.status === 'fulfilled') resolved.TenantSettingsFlows = flowSelectionStatus(flows.value);
    if (templates.status === 'fulfilled') resolved.TenantSettingsTemplates = templateStatus(templates.value?.total);
    cardStatuses.value = resolved;
  };

  onMounted(() => {
    loadCardStatuses();
  });

  const cardDefinitions = [
    {
      icon: '@',
      iconClass: 'icon-blue',
      accent: 'rgb(var(--sp-primary-rgb-6))',
      title: 'SMTP 邮件配置',
      desc: 'SMTP 地址、端口、账号、加密和发件人。',
      action: '配置邮件服务',
      name: 'TenantSettingsEmail',
      emphasis: true,
    },
    {
      icon: 'S',
      iconClass: 'icon-purple',
      accent: '#7b61ff',
      title: 'SSO 会话策略',
      desc: '启停、空闲超时和最大会话生命周期。',
      action: '配置 SSO 策略',
      name: 'TenantSettingsSso',
      emphasis: true,
    },
    {
      icon: 'A',
      iconClass: 'icon-amber',
      accent: '#d97706',
      title: '登录与账号',
      desc: '注册模式、登录方式、密码重置与会话选项。',
      action: '配置登录策略',
      name: 'TenantSettingsLogin',
    },
    {
      icon: 'B',
      iconClass: 'icon-indigo',
      accent: '#4338ca',
      title: '认证页外观',
      desc: '租户展示名、登录标题、主色、布局和平台背景。',
      action: '配置认证页',
      name: 'TenantSettingsAppearance',
    },
    {
      icon: 'ID',
      iconClass: 'icon-cyan',
      accent: '#0097a7',
      title: '社交身份源',
      desc: '当前租户可用的第三方登录供应商与密钥。',
      action: '管理身份源',
      name: 'TenantSettingsIdentitySources',
    },
    {
      icon: 'F',
      iconClass: 'icon-teal',
      accent: '#059669',
      title: '认证流程配置',
      desc: '当前租户的认证流程与覆盖项。',
      action: '管理认证流程',
      name: 'TenantSettingsFlows',
    },
    {
      icon: 'T',
      iconClass: 'icon-pink',
      accent: '#db2777',
      title: '扩展属性配置',
      desc: '用户、角色等主体的扩展字段定义。',
      action: '管理字段',
      name: 'TenantSettingsTemplates',
    },
  ];

  const cards = computed(() =>
    cardDefinitions.map((card) => ({
      ...card,
      status: cardStatuses.value[card.name] || UNKNOWN_STATUS,
    })),
  );

  const goTo = (name: string) => {
    router.push({ name });
  };
</script>

<style scoped lang="less">
  .tenant-settings-overview {
    padding: 4px 0;
  }

  .tenant-context {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    padding: 15px 24px;
    border-radius: 8px;
    background: linear-gradient(135deg, var(--sp-primary-1) 0%, #eef2ff 60%, var(--sp-color-fill-subtle) 100%);
    border: 1px solid var(--sp-color-fill-selected);
  }

  .tenant-context__name {
    display: block;
    font-size: 20px;
    color: var(--sp-color-text-primary);
  }

  .tenant-context__meta {
    display: block;
    margin-top: 9px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .section-head {
    margin: 14px 0 14px;

    h2 {
      margin: 0;
      font-size: 19px;
    }

    p {
      margin: 3px 0 0;
      color: var(--sp-color-text-tertiary);
    }
  }

  .card-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
  }

  .setting-card {
    min-height: 190px;
    padding: 22px 18px 18px;
    position: relative;
    overflow: hidden;
    border-radius: 8px;
    background: var(--sp-color-surface-container);
    // 描边统一走描边语义 token（原来借用的是填充色 token，值恰好相近但语义不对）。
    border: 1px solid var(--sp-color-border-default);
    display: flex;
    flex-direction: column;
    cursor: pointer;
    border-top-width: 0;
    transition:
      transform 0.2s,
      box-shadow 0.2s,
      border-color 0.2s;

    &::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 4px;
      background: var(--accent, rgb(var(--sp-primary-rgb-6)));
    }

    &:hover {
      transform: translateY(-4px);
      box-shadow: 0 10px 24px var(--sp-primary-alpha-14);
    }

    &.emphasis {
      // 强调卡片走和普通卡片完全一致的描边（常态/hover 都是 --sp-color-border-default），
      // 只靠顶部那层品牌渐变底色做强调；顶边 0 宽，由 ::before 的 4px accent 色条占据。
      background: linear-gradient(180deg, var(--sp-primary-1) 0%, var(--sp-color-surface-container) 55%);
    }
  }

  .card-icon {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 9px;
    color: #ffffff;
    font-size: 14px;
    font-weight: 700;
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.14);
  }

  .icon-blue {
    background: var(--sp-primary-gradient);
  }

  .icon-purple {
    background: linear-gradient(135deg, #7b61ff, #5b2ee6);
  }

  .icon-cyan {
    background: linear-gradient(135deg, #4dd0e1, #0097a7);
  }

  .icon-teal {
    background: linear-gradient(135deg, #34d399, #059669);
  }

  .icon-amber {
    background: linear-gradient(135deg, #fbbf24, #d97706);
  }

  .icon-pink {
    background: linear-gradient(135deg, #f472b6, #db2777);
  }

  .icon-indigo {
    background: linear-gradient(135deg, #6366f1, #4338ca);
  }

  .setting-card h3 {
    margin: 14px 0 4px;
    font-size: 16px;
  }

  .setting-card p {
    margin: 0;
    min-height: 42px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .card-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: auto;
    padding-top: 15px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .status {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--sp-success-6);

    &::before {
      content: '';
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }
  }

  .status--warn {
    color: var(--sp-warning-6);
  }

  .status--idle {
    color: var(--sp-color-text-tertiary);
  }

  .notice {
    margin-top: 18px;
    padding: 12px 14px;
    border: 1px solid var(--sp-primary-3);
    border-radius: 4px;
    background: var(--sp-primary-1);
    color: var(--sp-color-text-secondary);
  }

  .ownership {
    margin-top: 16px;
    padding: 14px 16px;
    border: 1px dashed var(--sp-color-fill-pressed);
    border-radius: 4px;
    color: var(--sp-color-text-secondary);
  }

  @media (max-width: 1080px) {
    .card-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 680px) {
    .card-grid {
      grid-template-columns: 1fr;
    }

    .tenant-context {
      align-items: flex-start;
      flex-direction: column;
    }
  }
</style>

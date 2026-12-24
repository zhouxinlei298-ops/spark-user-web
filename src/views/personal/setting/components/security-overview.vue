<template>
  <SpACard variant="borderless" class="security-overview">
    <SectionHeading
      :title="translate('userSetting.security.overview.title')"
      :description="translate('userSetting.security.overview.subtitle')"
    />

    <SpASpin :spinning="state.loading" class="overview-body">
      <div class="overview-progress">
        <span class="progress-label">{{ translate('userSetting.security.overview.progress') }}</span>
        <span class="progress-value">{{ doneCount }}/{{ checklist.length }}</span>
        <span class="progress-scale" aria-hidden="true">
          <i v-for="item in checklist" :key="item.key" :class="{ 'is-done': item.done }" />
        </span>
      </div>

      <ul class="overview-list">
        <li v-for="item in checklist" :key="item.key" :class="{ 'is-done': item.done }">
          <SpIcon :name="itemIcon(item.key)" class="state-icon" />
          <span class="state-label">{{ translate(`userSetting.security.overview.item.${item.key}`) }}</span>
          <SpATag class="state-tag" :color="item.done ? 'success' : 'default'">
            {{ item.done ? translate('userSetting.security.overview.configured') : translate('userSetting.security.overview.pending') }}
          </SpATag>
        </li>
      </ul>

      <p class="overview-tip">
        <SpIcon v-if="doneCount < checklist.length" name="icon-info-circle" class="tip-icon" />
        <SpIcon v-else name="icon-check-circle" class="tip-icon tip-icon--done" />
        <span>
          {{ tipText }}
        </span>
      </p>
    </SpASpin>
  </SpACard>
</template>

<script lang="ts" setup>
  import { computed } from 'vue';

  import { translate } from '@/locale';
  import SectionHeading from './section-heading.vue';
  import { securityChecklist, useSecurityOverview } from '../composables/security-overview';

  /** 清单项与图标一一对应；未知 key 回退到通用安全图标，避免新增项时渲染空白。 */
  const ITEM_ICONS: Record<string, string> = {
    passkey: 'SafetyCertificateOutlined',
    totp: 'ClockCircleOutlined',
    sms: 'MobileOutlined',
    recovery: 'KeyOutlined',
  };

  /**
   * 账号安全概览。
   *
   * <p>只做展示与建议：完成度来自「概览共享状态」，绑定判定由服务端列表接口给出，
   * 不在前端推断凭据是否可用。</p>
   */
  const { state } = useSecurityOverview();

  const checklist = computed(() =>
    securityChecklist({
      passkeyCount: state.passkeys.length,
      totpBound: state.totpBound,
      smsBound: state.smsBound,
      recoveryCodeCount: state.recoveryCodeCount,
      applicableMethods: state.applicableMethods,
    }),
  );
  const doneCount = computed(() => checklist.value.filter((item) => item.done).length);

  const itemIcon = (key: string) => ITEM_ICONS[key] || 'SafetyCertificateOutlined';

  /**
   * 说明文案按实际可用方式选择。
   *
   * <p>未启用 Passkey（没有 WebAuthn RP 配置）时不再提 Passkey，避免推荐用户做不到的事；
   * 全部配置完成时改用完成态文案。</p>
   */
  const tipText = computed(() => {
    if (doneCount.value >= checklist.value.length) {
      return translate('userSetting.security.overview.allConfigured');
    }
    const passkeyOffered = checklist.value.some((item) => item.key === 'passkey');
    return translate(passkeyOffered ? 'userSetting.security.overview.tip' : 'userSetting.security.overview.tipWithoutPasskey');
  });
</script>

<style scoped lang="less">
  .security-overview {
    border: 1px solid var(--sp-color-border-default);
    border-radius: 8px;
  }

  .overview-body {
    display: block;
  }

  .overview-progress {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--sp-color-text-secondary);
    font-size: 13px;
  }

  .progress-value {
    color: var(--sp-color-text-primary);
    font-weight: 600;
  }

  /* 分段刻度与清单一一对应，替代无法读出的细进度条。 */
  .progress-scale {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-left: auto;

    i {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--sp-color-fill-pressed);
    }

    i.is-done {
      background: var(--sp-success-6);
    }
  }

  .overview-list {
    padding: 0;
    margin: 12px 0 0;
    list-style: none;
    border-top: 1px solid var(--sp-color-border-weak);

    li {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 36px;
      padding: 8px 0;
      border-bottom: 1px solid var(--sp-color-border-weak);
      color: var(--sp-color-text-secondary);
      font-size: 13px;

      &:last-child {
        border-bottom: 0;
      }
    }
  }

  .state-icon {
    flex: 0 0 auto;
    color: var(--sp-color-text-tertiary);
    font-size: 16px;
  }

  .is-done .state-icon {
    color: var(--sp-success-6);
  }

  .state-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .state-tag {
    flex: 0 0 auto;
    margin-left: 12px;
  }

  .overview-tip {
    display: flex;
    gap: 6px;
    align-items: flex-start;
    padding-top: 12px;
    margin: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  .tip-icon {
    flex: 0 0 auto;
    margin-top: 2px;
  }

  .tip-icon--done {
    color: var(--sp-success-6);
  }

  /* 窄屏下卡片会落在主列下方并占满整行：清单改为两列，避免长条竖向堆叠。 */
  @media (max-width: 1080px) {
    .overview-list {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 24px;
    }
  }
</style>

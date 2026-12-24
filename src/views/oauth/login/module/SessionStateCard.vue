<template>
  <div class="session-state-card" aria-live="polite">
    <span class="session-state-icon" :class="variant">
      <SpIcon v-if="variant === 'safe'" name="icon-check-circle-fill" />
      <SpIcon v-else name="icon-exclamation-circle-fill" />
    </span>
    <h2 class="session-state-title">{{ title }}</h2>
    <p class="session-state-desc">{{ message }}</p>
    <ul v-if="variant === 'safe'" class="session-state-list">
      <li><SpIcon name="icon-check-circle" />会话令牌已清除</li>
      <li><SpIcon name="icon-check-circle" />本地缓存已清理</li>
      <li><SpIcon name="icon-check-circle" />连接已安全关闭</li>
    </ul>
    <SpAButton
      v-if="showAction"
      class="session-action-btn"
      type="primary"
      size="large"
      block
      :loading="Boolean(loading)"
      @click="$emit('action')"
    >
      {{ actionText }}
    </SpAButton>
    <SpAButton v-if="secondaryText" class="session-action-btn session-secondary-action" size="large" block @click="$emit('secondary')">
      {{ secondaryText }}
    </SpAButton>
  </div>
</template>

<script lang="ts" setup>
  withDefaults(
    defineProps<{
      variant?: 'safe' | 'warn';
      title: string;
      message: string;
      actionText?: string;
      secondaryText?: string;
      loading?: boolean;
      showAction?: boolean;
    }>(),
    {
      variant: 'warn',
      actionText: '重新认证',
      secondaryText: '',
      loading: false,
      showAction: true,
    },
  );

  defineEmits<{
    (e: 'action'): void;
    (e: 'secondary'): void;
  }>();
</script>

<style lang="less" scoped>
  .session-state-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .session-state-icon {
    display: grid;
    width: 56px;
    height: 56px;
    margin-bottom: 16px;
    place-items: center;
    border-radius: 16px;
    font-size: 28px;
  }

  .session-state-icon.safe {
    background: linear-gradient(145deg, #e4f6e8, #c4ecc9);
    color: #2bb673;
  }

  .session-state-icon.warn {
    background: linear-gradient(145deg, #fff3e0, #ffe0b2);
    color: #f7a000;
  }

  .session-state-title {
    margin: 0 0 8px;
    color: var(--oauth-text-heading);
    font-size: 24px;
    letter-spacing: -0.6px;
  }

  .session-state-desc {
    margin: 0 0 20px;
    color: var(--oauth-text-body);
    font-size: 15px;
    line-height: 1.6;
  }

  .session-state-list {
    display: grid;
    gap: 10px;
    width: 100%;
    padding: 16px 20px;
    margin: 0 0 24px;
    list-style: none;
    border: 1px solid var(--oauth-divider);
    border-radius: 10px;
    background: var(--oauth-input-bg);
    color: var(--oauth-text-label);
    font-size: 14px;
    text-align: left;
  }

  .session-state-list li {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .session-state-list :deep(.anticon) {
    color: var(--sp-color-strong-success);
    font-size: 16px;
  }

  :root[data-theme='dark'] .session-state-icon.safe {
    background: rgba(18, 183, 106, 0.16);
    color: #63d5a2;
  }

  :root[data-theme='dark'] .session-state-icon.warn {
    background: rgba(247, 160, 0, 0.16);
    color: #fbbf24;
  }

  .session-action-btn {
    width: 100%;
    height: 46px;
    border: 0;
    border-radius: var(--oauth-input-radius);
    background: var(--oauth-btn-gradient);
    color: var(--oauth-btn-ink);
    box-shadow: var(--oauth-btn-shadow);
    font-weight: 600;
  }

  .session-secondary-action {
    margin-top: 12px;
    background: var(--oauth-input-bg);
    color: var(--oauth-text-label);
    box-shadow: none;
  }
</style>

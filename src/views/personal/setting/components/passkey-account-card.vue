<template>
  <div class="passkey-account-card">
    <div class="passkey-account">
      <SpAAvatar :size="40" class="passkey-account-avatar">
        <img v-if="avatar" :src="avatar" alt="avatar" />
        <SpIcon v-else name="icon-user" />
      </SpAAvatar>
      <div class="passkey-account-copy">
        <span class="passkey-account-label">{{ translate('userSetting.security.passkey.accountLabel') }}</span>
        <span class="passkey-account-name">{{ account }}</span>
        <span v-if="meta" class="passkey-account-meta">{{ meta }}</span>
      </div>
    </div>
    <div v-if="$slots.default" class="passkey-account-extra">
      <slot />
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { computed } from 'vue';
  import { translate } from '@/locale';
  import { useUserStore } from '@/store';
  import { useAttachmentAccess } from '@/composables/use-attachment-access';
  import { toAttachmentReference } from '@/utils/attachment';

  /**
   * 当前账号信息块：绑定或撤销 Passkey 前，让用户确认操作对象是哪个账号。
   *
   * <p>登录态中的附件引用会经通用访问能力解析。命名弹窗与撤销确认框共用同一份展示，
   * 因此放在独立组件里，保证命令式弹窗（Modal.warning）也能吃到 scoped 样式。</p>
   */
  const userStore = useUserStore();
  const { url: resolvedAvatarUrl } = useAttachmentAccess(() => toAttachmentReference(userStore.avatar));
  const avatar = computed(() => resolvedAvatarUrl.value);
  const account = computed(() => {
    if (userStore.username) return `@${userStore.username}`;
    return userStore.name || userStore.nickname || '-';
  });
  const meta = computed(() => {
    const shown = account.value;
    return [userStore.name, userStore.nickname, userStore.email]
      .filter((item): item is string => Boolean(item) && item !== shown)
      .filter((item, index, list) => list.indexOf(item) === index)
      .join(' · ');
  });
</script>

<style scoped lang="less">
  .passkey-account {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    // 与 tenant-settings/overview 的 notice 同一套强调样式：主色浅底 + 主色描边
    background: var(--sp-primary-1);
    border: 1px solid var(--sp-primary-3);
    border-radius: 6px;
  }

  .passkey-account-avatar {
    flex: none;
    overflow: hidden;
    background: var(--sp-color-surface-container);
  }

  .passkey-account-copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .passkey-account-label {
    color: var(--sp-color-text-secondary);
    font-size: 12px;
    line-height: 1.4;
  }

  .passkey-account-name {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 15px;
    font-weight: 600;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .passkey-account-meta {
    overflow: hidden;
    color: var(--sp-color-text-secondary);
    font-size: 12px;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .passkey-account-extra {
    margin-top: 12px;
    color: var(--sp-color-text-primary);
    font-size: 14px;
    line-height: 1.6;
  }
</style>

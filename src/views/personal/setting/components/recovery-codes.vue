<template>
  <SettingRow
    icon="orange"
    :title="translate('userSetting.security.recovery.title')"
    :description="translate('userSetting.security.recovery.subtitle')"
    :status="{
      text:
        activeCount > 0
          ? `${translate('userSetting.security.recovery.remaining')}${activeCount}`
          : translate('userSetting.security.status.unbound'),
      color: activeCount > 0 ? 'success' : 'default',
    }"
  >
    <template #icon><SpIcon name="icon-save" /></template>
    <template #actions>
      <template v-if="activeCount > 0">
        <SpAButton type="primary" size="small" :loading="generating" @click="handleGenerate">
          {{ translate('userSetting.security.recovery.regenerate') }}
        </SpAButton>
        <SpAPopconfirm
          :title="translate('userSetting.security.recovery.revoke')"
          :description="translate('userSetting.security.recovery.revokeConfirm')"
          :ok-button-props="DANGER_OK_BUTTON_PROPS"
          :ok-text="translate('userSetting.security.recovery.confirm')"
          :cancel-text="translate('userSetting.cancel')"
          @confirm="handleRevoke"
        >
          <SpAButton type="text" danger size="small" :loading="revoking">
            {{ translate('userSetting.security.recovery.revoke') }}
          </SpAButton>
        </SpAPopconfirm>
      </template>
      <SpAButton v-else type="primary" size="small" :loading="generating" @click="handleGenerate">
        {{ translate('userSetting.security.recovery.generate') }}
      </SpAButton>
    </template>
  </SettingRow>

  <SpAlert v-if="activeCount > 0" type="warning" class="recovery-tip" :title="translate('userSetting.security.recovery.tip')" />

  <SpAModal
    v-model:open="codesVisible"
    :title="translate('userSetting.security.recovery.modalTitle')"
    :footer="false"
    :mask-closable="false"
    :width="460"
  >
    <SpAlert type="warning" class="recovery-tip" :title="translate('userSetting.security.recovery.onceTip')" />
    <ul class="recovery-list">
      <li v-for="code in codes" :key="code">{{ code }}</li>
    </ul>
    <div class="recovery-actions">
      <SpAButton type="primary" size="small" @click="handleCopyAll">
        {{ translate('userSetting.security.recovery.copyAll') }}
      </SpAButton>
      <SpAButton size="small" @click="handleDownloadFile">
        {{ translate('userSetting.security.recovery.downloadFile') }}
      </SpAButton>
      <SpAButton size="small" @click="codesVisible = false">
        {{ translate('userSetting.security.recovery.saved') }}
      </SpAButton>
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { message as Message } from 'antdv-next';
  import { generateRecoveryCodes, revokeRecoveryCodes } from '@/api/verification-credentials';
  import { translate } from '@/locale';
  import { downloadRecoveryCodesFile } from '@/utils/recovery-code-file';
  import SettingRow from './setting-row.vue';
  import { useSecurityOverview } from '../composables/security-overview';

  /**
   * 恢复码区块：一行入口 + 一次性明文弹窗。
   *
   * <p>剩余数量取自页面级概览状态；明文只在生成响应中出现一次，组件内即时展示后即丢弃。</p>
   */
  const { state, reload } = useSecurityOverview();
  const codes = ref<string[]>([]);
  const codesVisible = ref(false);
  const generating = ref(false);
  const revoking = ref(false);

  const activeCount = computed(() => state.recoveryCodeCount);

  const handleGenerate = async () => {
    generating.value = true;
    try {
      const batch = await generateRecoveryCodes();
      codes.value = Array.isArray(batch?.codes) ? batch.codes : [];
      codesVisible.value = codes.value.length > 0;
      if (codes.value.length === 0) {
        Message.error(translate('userSetting.security.recovery.generateFailed'));
      }
      await reload();
    } catch {
      Message.error(translate('userSetting.security.recovery.generateFailed'));
    } finally {
      generating.value = false;
    }
  };

  const handleRevoke = async () => {
    revoking.value = true;
    try {
      await revokeRecoveryCodes();
      Message.success(translate('userSetting.security.recovery.revokeSuccess'));
      await reload();
    } catch {
      Message.error(translate('userSetting.security.recovery.revokeFailed'));
    } finally {
      revoking.value = false;
    }
  };

  const handleCopyAll = async () => {
    const text = codes.value.join('\n');
    try {
      await navigator.clipboard.writeText(text);
      Message.success(translate('userSetting.security.recovery.copied'));
    } catch {
      Message.warning(translate('userSetting.security.recovery.copyFailed'));
    }
  };

  const handleDownloadFile = () => {
    const downloaded = downloadRecoveryCodesFile(codes.value);
    if (downloaded) {
      Message.success(translate('userSetting.security.recovery.downloaded'));
    } else {
      Message.warning(translate('userSetting.security.recovery.copyFailed'));
    }
  };
</script>

<style scoped lang="less">
  .recovery-tip {
    margin-top: 10px;
    margin-bottom: 12px;
  }

  .recovery-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    padding: 12px 16px;
    margin: 0;
    list-style: none;
    border: 1px dashed var(--sp-color-border-default);
    border-radius: 6px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    letter-spacing: 0.05em;
  }

  .recovery-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
  }
</style>

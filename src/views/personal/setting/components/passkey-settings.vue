<template>
  <SettingRow icon="cyan" :title="translate('userSetting.security.passkey.title')" :description="summary" :status="overviewStatus">
    <template #icon><SpIcon name="icon-unlock" /></template>
    <template #actions>
      <SpAButton type="primary" size="small" :loading="busy" @click="openAdd">
        {{ translate('userSetting.security.passkey.add') }}
      </SpAButton>
    </template>
  </SettingRow>

  <div v-if="state.manageablePasskeys.length" class="passkey-devices">
    <SettingRow
      v-for="item in state.manageablePasskeys"
      :key="item.id"
      nested
      :title="item.deviceName"
      :status="passkeyStatus(item)"
      :description="`${item.rpId} · ${formatDate(item.lastUsedAt || item.createdAt)}`"
    >
      <template #actions>
        <SpAButton
          v-if="item.status === 'ACTIVE'"
          type="text"
          size="small"
          :disabled="Boolean(lifecyclePendingId)"
          @click="openRename(item)"
        >
          {{ translate('userSetting.security.passkey.rename') }}
        </SpAButton>
        <SpAButton
          v-if="item.status === 'ACTIVE'"
          type="text"
          size="small"
          :loading="lifecyclePendingId === item.id"
          :disabled="Boolean(lifecyclePendingId)"
          @click="disable(item)"
        >
          {{ translate('userSetting.security.passkey.disable') }}
        </SpAButton>
        <SpAButton
          v-else-if="item.status === 'DISABLED'"
          type="text"
          size="small"
          :loading="lifecyclePendingId === item.id"
          :disabled="Boolean(lifecyclePendingId)"
          @click="enable(item)"
        >
          {{ translate('userSetting.security.passkey.enable') }}
        </SpAButton>
        <SpAButton
          type="text"
          danger
          size="small"
          :loading="lifecyclePendingId === item.id"
          :disabled="Boolean(lifecyclePendingId)"
          @click="revoke(item)"
        >
          {{ translate('userSetting.security.passkey.revoke') }}
        </SpAButton>
      </template>
      <SpACollapse ghost class="passkey-technical-details">
        <SpACollapsePanel key="technical" :header="translate('userSetting.security.passkey.technicalDetails')">
          <SpADescriptions :column="1" size="small">
            <SpADescriptionsItem label="AAGUID">{{ textOrUnrecorded(item.aaguid) }}</SpADescriptionsItem>
            <SpADescriptionsItem :label="translate('userSetting.security.passkey.attestationTypeLabel')">
              {{ textOrUnrecorded(item.attestationType) }}
            </SpADescriptionsItem>
            <SpADescriptionsItem :label="translate('userSetting.security.passkey.attestationFormatLabel')">
              {{ textOrUnrecorded(item.attestationFormat) }}
            </SpADescriptionsItem>
            <SpADescriptionsItem :label="translate('userSetting.security.passkey.transportsLabel')">
              {{ formatTransports(item.transports) }}
            </SpADescriptionsItem>
            <SpADescriptionsItem :label="translate('userSetting.security.passkey.lastUsedLabel')">
              {{ formatDate(item.lastUsedAt) }}
            </SpADescriptionsItem>
            <SpADescriptionsItem :label="translate('userSetting.security.passkey.backupEligibleLabel')">
              {{
                item.backupEligible
                  ? translate('userSetting.security.passkey.backupEligible')
                  : translate('userSetting.security.passkey.backupNotEligible')
              }}
            </SpADescriptionsItem>
            <SpADescriptionsItem :label="translate('userSetting.security.passkey.backupStateLabel')">
              {{
                item.backupState
                  ? translate('userSetting.security.passkey.backedUp')
                  : translate('userSetting.security.passkey.notBackedUp')
              }}
            </SpADescriptionsItem>
            <SpADescriptionsItem :label="translate('userSetting.security.passkey.cloneWarningAtLabel')">
              {{ formatDate(item.cloneWarningAt) }}
            </SpADescriptionsItem>
          </SpADescriptions>
        </SpACollapsePanel>
      </SpACollapse>
    </SettingRow>
  </div>

  <SpAModal
    v-model:open="nameVisible"
    :title="translate(nameModalTitleKey)"
    :width="460"
    :mask-closable="false"
    :confirm-loading="busy"
    @ok="confirmName"
    @cancel="discardNameInput"
  >
    <SpAForm :model="nameForm" layout="vertical">
      <div class="passkey-account-block">
        <PasskeyAccountCard />
      </div>
      <SpAFormItem name="name" :label="translate('userSetting.security.passkey.nameLabel')">
        <SpAInput
          v-model:value="nameValue"
          :max-length="120"
          :placeholder="translate('userSetting.security.passkey.namePrompt')"
          allow-clear
        />
      </SpAFormItem>
      <div v-if="nameMode === 'add'" class="passkey-name-hint">
        {{ translate('userSetting.security.passkey.nameHint') }}
      </div>
    </SpAForm>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, h, reactive, ref, toRef } from 'vue';
  import { message as Message, Modal } from 'antdv-next';
  import {
    browserPublicKeyCreationOptions,
    getPasskeyRegistrationOptions,
    passkeyRegistrationProof,
    registerPasskey,
    disablePasskey,
    enablePasskey,
    renamePasskey,
    revokePasskey,
    type PasskeyCredential,
    type PasskeyRegistrationOptions,
    type WebAuthnRegistrationCredential,
  } from '@/api/passkeys';
  import { translate } from '@/locale';
  import PasskeyAccountCard from './passkey-account-card.vue';
  import SettingRow from './setting-row.vue';
  import { useSecurityOverview } from '../composables/security-overview';

  /**
   * Passkey 凭据区块：一行概览 + 每个设备一行 + 命名弹窗。
   *
   * <p>列表与计数取页面级概览状态，新增/重命名/撤销后统一 reload，保证概览卡与本区块一致。</p>
   */
  const { state, reload } = useSecurityOverview();
  const busy = ref(false);
  /** 命名弹窗同时服务「新增」与「重命名」，两者只在标题和提交动作上不同。 */
  const nameVisible = ref(false);
  const nameForm = reactive({ name: '' });
  const nameValue = toRef(nameForm, 'name');
  const nameMode = ref<'add' | 'rename'>('add');
  const renameTarget = ref<PasskeyCredential>();
  /** 生命周期操作按行反馈；一次只触发一行，避免同一凭据并发状态竞争。 */
  const lifecyclePendingId = ref<number>();
  /** 新增流程中已申请的注册 challenge；命名确认后立即消费，用户取消则不登记。 */
  const pendingRegistration = ref<PasskeyRegistrationOptions>();

  const nameModalTitleKey = computed(() =>
    translate(nameMode.value === 'add' ? 'userSetting.security.passkey.addTitle' : 'userSetting.security.passkey.renameTitle'),
  );

  /**
   * 新增 Passkey 的默认名称：生成「Passkey-N」，编号取当前生效凭据里的最大编号加一。
   *
   * <p>浏览器选择器（iCloud 钥匙串 / Google 密码管理工具 / Chrome 个人资料 / 跨设备手机 /
   * 安全密钥）是浏览器原生 UI，页面与服务端都拿不到用户点了哪一项，因此不再用 UA 猜设备名。
   * 名称由用户按需填写，留空即使用本默认值，注册后仍可在列表里重命名。
   * 列表含 ACTIVE 与 DISABLED（REVOKED 不再下发）；编号按可管理凭据计算，避免停用凭据
   * 占用的默认名被新凭据重复使用。</p>
   */
  const defaultPasskeyName = () => {
    const prefix = translate('userSetting.security.passkey.defaultName');
    const pattern = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-(\\d+)$`);
    const nextIndex =
      state.manageablePasskeys.reduce((max, item) => {
        const match = pattern.exec(item.deviceName.trim());
        return match ? Math.max(max, Number(match[1])) : max;
      }, 0) + 1;
    return `${prefix}-${nextIndex}`;
  };

  /**
   * 凭据类型标签：由认证器上报的 backupEligible/backupState 推断，不依赖用户自选。
   *
   * <p>「可备份且已备份」是同步型 Passkey（iCloud 钥匙串、Google 密码管理工具等）；
   * 「不可备份」是设备绑定凭据（Windows Hello、安全密钥等）；「可备份但当前未备份」属中间态，
   * 不展示标签。认证器具体厂商型号协议层不提供，无法区分 iCloud / Google / Chrome 个人资料。</p>
   */
  const passkeyStatus = (item: PasskeyCredential): { text: string; color: string } | undefined => {
    if (item.status === 'DISABLED') {
      return { text: translate('userSetting.security.passkey.disabledBadge'), color: 'warning' };
    }
    if (item.backupEligible && item.backupState) {
      return { text: translate('userSetting.security.passkey.syncBadge'), color: 'blue' };
    }
    if (!item.backupEligible) {
      return { text: translate('userSetting.security.passkey.deviceBoundBadge'), color: 'default' };
    }
    return undefined;
  };

  const overviewStatus = computed(() => {
    if (state.passkeys.length) {
      return { text: translate('userSetting.security.status.bound'), color: 'success' };
    }
    if (state.manageablePasskeys.length) {
      return { text: translate('userSetting.security.passkey.disabledBadge'), color: 'warning' };
    }
    return { text: translate('userSetting.security.status.unbound'), color: 'default' };
  });

  const summary = computed(() => {
    if (state.passkeys.length) {
      return `${translate('userSetting.security.methods.passkeyBound')}${state.passkeys.length}${translate(
        'userSetting.security.methods.deviceUnit',
      )}`;
    }
    if (state.manageablePasskeys.length) {
      return `${translate('userSetting.security.passkey.disabledPrefix')}${state.manageablePasskeys.length}${translate(
        'userSetting.security.passkey.disabledSuffix',
      )}`;
    }
    return translate('userSetting.security.passkey.subtitle');
  });

  const safeError = (error: unknown, fallback: string) => {
    const name = typeof DOMException !== 'undefined' && error instanceof DOMException ? error.name : '';
    if (name === 'NotAllowedError' || name === 'AbortError') return translate('userSetting.security.passkey.canceled');
    if (name === 'NotSupportedError' || name === 'SecurityError') return translate('userSetting.security.passkey.unsupported');
    return fallback;
  };

  const serverMessage = (error: unknown): string => (error instanceof Error && error.message ? error.message : '');

  /**
   * 新增 Passkey 分为「申请 challenge → 确认设备名 → 触发 WebAuthn ceremony」三步。
   *
   * <p>确认必须发生在 ceremony 之前：否则凭据已在系统/浏览器生成，用户取消会留下
   * 「设备已创建但未登记」的中间态。challenge 申请仍留在按钮点击的用户手势内完成，
   * 确认后立即调用 credentials.create()，满足 Safari 对用户激活上下文的要求；
   * 设备名可留空（回落默认名），确认按钮本身即是第二次用户激活。</p>
   */
  const openAdd = async () => {
    if (typeof window.PublicKeyCredential !== 'function' || !navigator.credentials?.create) {
      Message.warning(translate('userSetting.security.passkey.unsupported'));
      return;
    }
    busy.value = true;
    try {
      pendingRegistration.value = await getPasskeyRegistrationOptions();
      nameMode.value = 'add';
      nameValue.value = defaultPasskeyName();
      nameVisible.value = true;
    } catch (error) {
      const message = serverMessage(error);
      if (message.includes('数量已达上限')) {
        Message.warning(message);
      } else {
        Message.error(safeError(error, translate('userSetting.security.passkey.addFailed')));
      }
    } finally {
      busy.value = false;
    }
  };

  const confirmAdd = async (): Promise<boolean> => {
    const options = pendingRegistration.value;
    if (!options) {
      Message.warning(translate('userSetting.security.passkey.addFailed'));
      return false;
    }
    // 设备名可留空：留空时回落默认名，注册后仍可在列表里重命名。
    const deviceName = nameValue.value.trim() || defaultPasskeyName();
    busy.value = true;
    try {
      const credential = await navigator.credentials.create({ publicKey: browserPublicKeyCreationOptions(options.publicKey) });
      if (!credential || typeof credential !== 'object' || !('response' in credential)) {
        throw new Error('passkey registration was canceled');
      }
      await registerPasskey(passkeyRegistrationProof(credential as WebAuthnRegistrationCredential, options.challengeId, deviceName));
      Message.success(translate('userSetting.security.passkey.addSuccess'));
      await reload();
      return true;
    } catch (error) {
      Message.error(safeError(error, translate('userSetting.security.passkey.addFailed')));
      // 无论成功或失败都关闭弹窗：challenge 已消费或失效，重试需要重新申请。
      return true;
    } finally {
      busy.value = false;
      pendingRegistration.value = undefined;
    }
  };

  const openRename = (item: PasskeyCredential) => {
    nameMode.value = 'rename';
    renameTarget.value = item;
    nameValue.value = item.deviceName;
    nameVisible.value = true;
  };

  const confirmRename = async (): Promise<boolean> => {
    const target = renameTarget.value;
    const value = nameValue.value.trim();
    if (!target || !value) {
      Message.warning(translate('userSetting.security.passkey.namePrompt'));
      return false;
    }
    try {
      await renamePasskey(target.id, value);
      Message.success(translate('userSetting.security.passkey.renameSuccess'));
      await reload();
      return true;
    } catch {
      Message.error(translate('userSetting.security.passkey.renameFailed'));
      return false;
    }
  };

  /** 弹窗被取消/关闭时丢弃待用 challenge 与临时状态，避免残留脏数据。 */
  const discardNameInput = () => {
    pendingRegistration.value = undefined;
    renameTarget.value = undefined;
  };

  const confirmName = async (): Promise<boolean> => {
    const confirmed = nameMode.value === 'add' ? await confirmAdd() : await confirmRename();
    if (confirmed) nameVisible.value = false;
    return confirmed;
  };

  const transitionStatus = async (item: PasskeyCredential, action: 'disable' | 'enable'): Promise<void> => {
    if (lifecyclePendingId.value) return;
    lifecyclePendingId.value = item.id;
    try {
      const updated = action === 'disable' ? await disablePasskey(item.id) : await enablePasskey(item.id);
      if (!updated) {
        throw new Error('credential state transition was rejected');
      }
      Message.success(
        translate(action === 'disable' ? 'userSetting.security.passkey.disableSuccess' : 'userSetting.security.passkey.enableSuccess'),
      );
      await reload();
    } catch {
      Message.error(
        translate(action === 'disable' ? 'userSetting.security.passkey.disableFailed' : 'userSetting.security.passkey.enableFailed'),
      );
    } finally {
      lifecyclePendingId.value = undefined;
    }
  };

  const disable = (item: PasskeyCredential) => transitionStatus(item, 'disable');

  const enable = (item: PasskeyCredential) => transitionStatus(item, 'enable');

  const revoke = (item: PasskeyCredential) => {
    Modal.warning({
      title: translate('userSetting.security.passkey.revokeTitle'),
      // 撤销同样是敏感操作：确认框先展示当前账号，再说明撤销后果。
      content: () =>
        h(PasskeyAccountCard, null, {
          default: () => translate('userSetting.security.passkey.revokeConfirm'),
        }),
      okText: translate('userSetting.security.passkey.revoke'),
      async onOk() {
        if (lifecyclePendingId.value) return;
        lifecyclePendingId.value = item.id;
        try {
          const revoked = await revokePasskey(item.id);
          if (!revoked) {
            throw new Error('credential revoke was rejected');
          }
          Message.success(translate('userSetting.security.passkey.revokeSuccess'));
          await reload();
        } catch (error) {
          // 后端返回可区分错误码 IAM_PASSKEY_LAST_RECOVERY_METHOD_REQUIRED（保留最后凭据保护）；
          // 兼容旧版英文消息判断。其余失败维持通用撤销失败提示。
          const errorLike = error as { message?: string; data?: { errorCode?: string } } | undefined;
          const lastCredentialRequired =
            errorLike?.data?.errorCode === 'IAM_PASSKEY_LAST_RECOVERY_METHOD_REQUIRED'
            || (errorLike?.message ?? '').includes('recovery method');
          Message.error(
            lastCredentialRequired
              ? translate('userSetting.security.passkey.lastCredential')
              : translate('userSetting.security.passkey.revokeFailed'),
          );
        } finally {
          lifecyclePendingId.value = undefined;
        }
      },
    });
  };

  const formatDate = (value?: string | null) =>
    value ? new Date(value).toLocaleString() : translate('userSetting.security.passkey.neverUsed');

  const textOrUnrecorded = (value?: string | null) => value?.trim() || translate('userSetting.security.passkey.notRecorded');

  const formatTransports = (value: string) =>
    value
      .split(',')
      .map((transport) => transport.trim())
      .filter(Boolean)
      .join(' · ') || translate('userSetting.security.passkey.notRecorded');
</script>

<style scoped lang="less">
  .passkey-account-block {
    margin-bottom: 18px;
  }

  .passkey-name-hint {
    margin-top: -10px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 20px;
  }

  .passkey-technical-details {
    margin-top: 6px;

    :deep(> .ant-collapse-item > .ant-collapse-header) {
      padding-left: 0;
      color: var(--sp-color-text-secondary);
      font-size: 12px;
    }

    :deep(> .ant-collapse-item > .ant-collapse-content) {
      background: transparent;
    }
  }

  .passkey-devices {
    padding-left: 44px;
    margin-top: 10px;
  }

  @media (max-width: 720px) {
    .passkey-devices {
      padding-left: 0;
    }
  }
</style>

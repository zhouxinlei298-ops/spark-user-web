<template>
  <SpAModal
    :open="open"
    :width="520"
    :ok-text="'确认'"
    :cancel-text="'取消'"
    :ok-button-props="{ danger: true }"
    :unmount-on-close="true"
    @ok="handleConfirm"
    @cancel="handleCancel"
    @update:open="$emit('update:open', $event)"
  >
    <template #title>
      <div class="danger-modal-title"><SpIcon name="icon-exclamation-circle-fill" /> 警告：危险操作！</div>
    </template>
    <div class="danger-modal-content">
      <SpATypographyTitle :level="5">
        您即将删除租户[<span class="danger-info">{{ tenantId }}</span
        >]
      </SpATypographyTitle>
      <p>这将导致：</p>
      <ul>
        <li>[✓] 数据永久丢失</li>
        <li>[✓] 相关关联信息被清除</li>
        <li>[✓] 无法通过任何方式恢复</li>
      </ul>
      <!-- 051 M3（D8）：typed confirm 升级为实体绑定值——逼视线回到"删的是哪一个"。 -->
      <p
        >请输入该租户的租户编码 <span class="danger-text">{{ tenantId }}</span> 确认您的操作。</p
      >
      <SpAInput v-model:value="deleteConfirmValue" :placeholder="'请输入 ' + tenantId" />
    </div>
  </SpAModal>

  <MfaVerifyModal
    :flow="mfa.flow"
    @verify="mfa.handleVerify"
    @webauthn-verify="mfa.handleWebAuthnVerify"
    @cancel="mfa.handleCancel"
    @resend="mfa.handleResend"
    @method-change="mfa.handleMethodChange"
    @bound="mfa.handleBound"
    @expired-retry="mfa.handleExpiredRetry"
      @failed-retry="mfa.handleFailedRetry"
  />
</template>

<script lang="ts" setup>
  import { message as Message } from 'antdv-next';
  import { deleteById } from '@/api/tenant';
  import { SENSITIVE_OPERATION_SCENES } from '@/api/sensitive-operation';
  import MfaVerifyModal from '@/components/MfaVerifyModal/index.vue';
  import { useMfaAction } from '@/composables/useMfaAction';

  const props = defineProps({
    open: {
      type: Boolean,
      required: true,
    },
    tenantId: {
      type: [String, Number],
      default: '',
    },
    rowId: {
      type: [String, Number],
      required: true,
    },
  });

  const emit = defineEmits(['update:open', 'success']);

  const deleteConfirmValue = ref('');
  const mfa = useMfaAction();

  const handleConfirm = async () => {
    if (deleteConfirmValue.value !== String(props.tenantId)) {
      Message.error(`请输入该租户的租户编码 ${props.tenantId} 确认删除操作`);
      return false;
    }
    // runWithMfa 的 Promise 在整条流结束后 resolve；params 与删除请求体同源同值（§4.2）。
    const request = { id: props.rowId };
    const data = await mfa.runWithMfa<any>({
      scene: SENSITIVE_OPERATION_SCENES.TENANT_DELETE,
      operationReference: String(props.rowId),
      params: { id: String(props.rowId) },
      action: () => deleteById(request),
    });
    if (data) {
      Message.success('删除成功');
      emit('success');
      emit('update:open', false);
      return true;
    }
    if (data === false) {
      // 仅当接口明确返回失败时提示；MFA 取消/失败由弹窗状态机呈现，保持静默。
      Message.error({ content: '删除失败', duration: 2 });
    }
    return false;
  };

  const handleCancel = () => {
    deleteConfirmValue.value = '';
  };

  watch(
    () => props.open,
    (open) => {
      if (open) {
        deleteConfirmValue.value = '';
      }
    },
  );
</script>

<style scoped lang="less">
  .danger-modal-title {
    font-size: 16px;
    font-weight: bold;
    color: var(--sp-danger-6);
  }

  .danger-modal-content {
    line-height: 1.8;

    p {
      margin-bottom: 12px;
    }

    ul {
      margin-left: 20px;
      margin-bottom: 12px;
    }
  }

  .danger-info {
    color: var(--sp-danger-6);
  }

  .danger-text {
    color: var(--sp-danger-6);
    text-decoration: underline;
  }
</style>

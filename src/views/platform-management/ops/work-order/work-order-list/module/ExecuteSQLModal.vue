<template>
  <SpAModal
    v-model:open="modalVisible"
    :width="500"
    title="执行SQL验证"
    ok-text="确认执行"
    cancel-text="取消"
    :confirm-loading="submitLoading"
    @ok="handleBeforeOk"
    @cancel="handleClose"
  >
    <div style="padding: 20px">
      <SpAForm ref="formRef" :model="formModel" :rules="formRules" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" label-align="end">
        <SpAFormItem name="executorName" label="执行人姓名" required>
          <SpAInput v-model:value="formModel.executorName" placeholder="请输入执行人姓名" />
        </SpAFormItem>
      </SpAForm>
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
  import type { FormInstance } from 'antdv-next';
  import { message as Message } from 'antdv-next';
  import { executeSQL } from '@/api/work-order';
  import { SENSITIVE_OPERATION_SCENES } from '@/api/sensitive-operation';
  import MfaVerifyModal from '@/components/MfaVerifyModal/index.vue';
  import { useMfaAction } from '@/composables/useMfaAction';

  const props = defineProps({
    open: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    data: {
      type: Object,
      required: false,
      default: () => ({}),
    },
  });

  const emit = defineEmits(['event']);

  const formRef = ref<FormInstance>();
  const modalVisible = ref(false);
  const submitLoading = ref(false);
  const mfa = useMfaAction();

  const formModel = ref({
    executorName: '',
  });

  const formRules = {
    executorName: [{ required: true, message: '请输入执行人姓名' }],
  };

  const reset = () => {
    formRef.value?.resetFields();
    formRef.value?.clearValidate();
    formModel.value = {
      executorName: '',
    };
  };

  const handleClose = () => {
    reset();
    emit('event', 'close');
  };

  const handleBeforeOk = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 必须用 try/catch 判断校验失败，不能以返回值真假作判断。
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    submitLoading.value = true;
    try {
      const { id, orderNo } = props.data;
      // runWithMfa 返回的 Promise 在整条流（挑战→验证→静默执行）结束后 resolve；
      // 步进证据消费按 (id) 哈希绑定，params 必须与执行请求体一致（§4.2）。
      const result = await mfa.runWithMfa<boolean>({
        scene: SENSITIVE_OPERATION_SCENES.SQL_WORK_ORDER_EXECUTE,
        operationReference: String(orderNo ?? id),
        params: { id: String(id) },
        action: () =>
          executeSQL({
            id,
            executorName: formModel.value.executorName,
          }),
        onConflict: () => emit('event', 'refresh'),
      });
      if (result) {
        Message.success('执行SQL成功');
        handleClose();
        emit('event', 'refresh');
      }
    } catch (_error) {
      // MFA 弹窗状态机已承担错误呈现（挑战/验证/执行），此处不再重复提示。
    } finally {
      submitLoading.value = false;
    }
  };

  watch(
    () => props.open,
    (newValue) => {
      modalVisible.value = newValue;
      if (newValue) {
        reset();
      }
    },
    { immediate: true },
  );
</script>

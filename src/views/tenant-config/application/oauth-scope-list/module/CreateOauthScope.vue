<template>
  <SpAModal
    v-model:open="modalVisible"
    :width="620"
    :title="title"
    ok-text="保存"
    cancel-text="取消"
    @ok="handleBeforeOk"
    @cancel="handleClose"
  >
    <SpAForm ref="formRef" :model="formModel" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" label-align="end">
      <SpAFormItem name="scopeCode" label="Scope 编码" :rules="scopeCodeRules">
        <SpAInput
          v-model:value="formModel.scopeCode"
          :max-length="128"
          :placeholder="isEdit ? '' : '如 app:read 或 mfa_status'"
          :disabled="isEdit"
        />
      </SpAFormItem>
      <SpAFormItem name="scopeName" label="Scope 名称" :rules="[{ required: true, message: '请输入 Scope 名称' }]">
        <SpAInput v-model:value="formModel.scopeName" :max-length="128" placeholder="如 用户资料" />
      </SpAFormItem>
      <SpAFormItem name="description" label="描述">
        <SpATextarea
          v-model:value="formModel.description"
          :max-length="255"
          allow-clear
          show-count
          :auto-size="{ minRows: 2, maxRows: 4 }"
          placeholder="该 Scope 的用途说明"
        />
      </SpAFormItem>
      <SpAFormItem name="minAcr" label="最低 ACR">
        <SpAInput v-model:value="formModel.minAcr" :max-length="64" placeholder="留空不限制，如 urn:mace:incommon:iap:silver" />
      </SpAFormItem>
      <SpAFormItem name="consentRequired">
        <SpASwitch v-model:checked="formModel.consentRequired" />
        <span class="inline-hint">开启后该 Scope 始终需要用户二次确认授权，客户端无法自动批准。</span>
      </SpAFormItem>
      <SpAFormItem name="displayOnConsent">
        <SpASwitch v-model:checked="formModel.displayOnConsent" />
        <span class="inline-hint">关闭后该 Scope 在授权同意页不可见，对所有客户端自动批准（技术型 Scope 适用）。</span>
      </SpAFormItem>
      <SpAFormItem name="discoveryEnabled">
        <SpASwitch v-model:checked="formModel.discoveryEnabled" />
        <span class="inline-hint">关闭后该 Scope 不出现在 OIDC Discovery 中。</span>
      </SpAFormItem>
      <SpAFormItem name="status">
        <SpASwitch v-model:checked="formModel.status" />
        <span class="inline-hint">禁用后该 Scope 在所有应用中不可用。</span>
      </SpAFormItem>
    </SpAForm>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, ref, watchEffect } from 'vue';
  import { message as Message } from 'antdv-next';
  import { save, update } from '@/api/oauth-scope';

  const props = defineProps({
    open: { type: Boolean, required: true, default: () => false },
    data: { type: Object, required: false, default: () => null },
  });
  const emit = defineEmits(['event']);

  const modalVisible = ref(props.open);
  const formRef = ref();
  const scopeCodeRules = [
    { required: true, message: '请输入 Scope 编码' },
    {
      match: /^[a-zA-Z][a-zA-Z0-9_:.-]{0,127}$/,
      message: '以字母开头，仅含字母、数字、下划线、冒号、点、短横线',
    },
  ];

  const generateFormModel = () => ({
    id: undefined as number | undefined,
    scopeCode: '',
    scopeName: '',
    description: '',
    minAcr: '',
    consentRequired: false,
    displayOnConsent: true,
    discoveryEnabled: true,
    status: true,
  });
  const formModel = ref(generateFormModel());

  const isEdit = computed(() => !!formModel.value.id);
  const title = computed(() => (isEdit.value ? '编辑 Scope' : '新建自定义 Scope'));

  const reset = () => {
    formModel.value = generateFormModel();
  };

  const handleClose = () => {
    emit('event', 'close');
    reset();
  };

  const handleBeforeOk = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 必须用 try/catch 判断校验失败，不能以返回值真假作判断。
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    const submitData = { ...formModel.value, scopeType: 'CUSTOM', isSystemLocked: false };
    const result = isEdit.value ? await update(submitData) : await save(submitData);
    if (result) {
      Message.success(isEdit.value ? 'Scope 已更新' : 'Scope 已新建');
      emit('event', 'success');
      modalVisible.value = false;
    } else {
      // 保存接口已在上分支提示失败；此处无需额外处理。
    }
  };

  watchEffect(() => {
    modalVisible.value = props.open;
    if (props.open) {
      reset();
      if (props.data) {
        formModel.value = { ...generateFormModel(), ...props.data };
      }
    }
  });
</script>

<style scoped lang="less">
  .inline-hint {
    margin-left: 12px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }
</style>

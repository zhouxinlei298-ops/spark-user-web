<template>
  <SpAModal
    v-model:open="modalVisible"
    centered
    :width="680"
    title="用途绑定"
    ok-text="保存"
    cancel-text="取消"
    :confirm-loading="saving"
    @ok="handleBeforeOk"
    @cancel="handleClose"
  >
    <SpAForm ref="formRef" :model="form" :label-col="{ span: 5 }" :wrapper-col="{ span: 19 }" label-align="end">
      <SpAFormItem name="serviceCode" label="消费服务" :rules="[{ required: true, message: '请选择消费服务' }]">
        <SpASelect v-model:value="form.serviceCode" :options="serviceOptions" :disabled="!!form.id" />
      </SpAFormItem>
      <SpAFormItem name="scopeType" label="作用域" :rules="[{ required: true, message: '请选择作用域' }]">
        <SpASelect v-model:value="form.scopeType" :options="scopeOptions" :disabled="!!form.id" @change="scopeChanged" />
      </SpAFormItem>
      <SpAFormItem name="scopeId" label="作用域标识" :rules="[{ required: true, message: '请填写作用域标识' }]">
        <SpAInput v-model:value="form.scopeId" :disabled="form.scopeType === 'PLATFORM'" placeholder="PLATFORM 或租户ID" />
      </SpAFormItem>
      <SpAFormItem name="purpose" label="用途" :rules="[{ required: true, message: '请选择用途' }]">
        <SpASelect v-model:value="form.purpose" :options="purposeOptions" :disabled="!!form.id" />
      </SpAFormItem>
      <SpAFormItem name="configId" label="固定配置" :rules="[{ required: true, message: '请选择固定配置' }]">
        <SpASelect v-model:value="form.configId" :options="configOptions" />
      </SpAFormItem>
      <SpAFormItem label="启用新写">
        <SpASwitch v-model:checked="form.enabled" />
      </SpAFormItem>
    </SpAForm>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, ref, watchEffect } from 'vue';
  import { message as Message } from 'antdv-next';
  import { saveBinding, type OssBinding, type OssPurpose, type OssStorageConfig } from '@/api/oss-storage';
  import { optionLabel, toValueOptions, type OssDictionaryOptions } from '@/api/oss-dictionary';

  const props = defineProps({
    open: { type: Boolean, required: true },
    data: { type: Object as () => OssBinding | null, required: false, default: () => null },
    configs: { type: Array as () => OssStorageConfig[], required: true },
    services: { type: Array as () => string[], required: true },
    dictionary: { type: Object as () => OssDictionaryOptions, required: true },
  });
  const emit = defineEmits(['event']);
  const modalVisible = ref(props.open);
  const formRef = ref();
  const saving = ref(false);
  const empty = (): OssBinding => ({
    id: '',
    serviceCode: '',
    scopeType: 'PLATFORM',
    scopeId: 'PLATFORM',
    purpose: 'BUSINESS_ATTACHMENT',
    configId: '',
    enabled: true,
    version: 0,
  });
  const form = ref<OssBinding>(empty());
  const serviceOptions = computed(() =>
    props.services.map((value) => ({
      value,
      label: optionLabel(props.dictionary.service, value),
    })),
  );
  const configOptions = computed(() =>
    props.configs.map((item) => ({
      value: item.id,
      label: `${item.name}（${optionLabel(props.dictionary.purpose, item.purpose)} · ${item.clientId}）`,
    })),
  );
  const scopeOptions = [
    { value: 'PLATFORM', label: '平台' },
    { value: 'TENANT', label: '租户' },
  ];
  const purposeOptions = computed(() => toValueOptions(props.dictionary.purpose));

  function scopeChanged() {
    form.value.scopeId = form.value.scopeType === 'PLATFORM' ? 'PLATFORM' : '';
  }

  function handleClose() {
    emit('event', 'close');
    form.value = empty();
  }

  async function handleBeforeOk() {
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    saving.value = true;
    try {
      const receipt = await saveBinding({ ...form.value });
      Message.success(receipt?.targets?.length ? '绑定已保存，发布任务已入队' : '绑定已保存');
      modalVisible.value = false;
      emit('event', 'close');
      emit('event', 'success');
    } catch {
      // 请求层负责展示后端错误。
    } finally {
      saving.value = false;
    }
  }

  watchEffect(() => {
    modalVisible.value = props.open;
    if (props.open) {
      form.value = { ...empty(), ...(props.data || {}) };
      if (!form.value.id) {
        form.value.purpose = (purposeOptions.value[0]?.value || form.value.purpose) as OssPurpose;
      }
    }
  });
</script>

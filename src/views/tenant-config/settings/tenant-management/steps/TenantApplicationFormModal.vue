<template>
  <SpAModal
    :open="open"
    :title="editing ? '编辑应用' : '新增应用'"
    width="640px"
    :mask-closable="false"
    :unmount-on-close="true"
    @cancel="close"
    @update:open="(v) => emit('update:open', v)"
    @ok="submit"
  >
    <SpAForm ref="formRef" :model="model" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
      <SpAFormItem name="appType" label="类型" :rules="[{ required: true, message: '请选择应用类型' }]">
        <SpASelect v-model:value="model.appType" :options="appTypeOptions" placeholder="请选择应用类型" />
      </SpAFormItem>
      <SpAFormItem name="appName" label="应用名称" :rules="[{ required: true, whitespace: true, message: '请填写应用名称' }]">
        <SpAInput v-model:value="model.appName" :max-length="100" />
      </SpAFormItem>
      <SpAFormItem name="describe" label="描述">
        <SpAInput v-model:value="model.describe" :max-length="500" />
      </SpAFormItem>
      <SpAFormItem name="appUrl" label="首页" :rules="[{ required: true, message: '请填写应用首页' }]">
        <SpAInput v-model:value="model.appUrl" :max-length="500" placeholder="https://..." />
      </SpAFormItem>
      <SpAFormItem name="redirectUri" label="登录回调" :rules="[{ required: true, whitespace: true, message: '请填写登录回调' }]">
        <SpAInput v-model:value="model.redirectUri" :max-length="500" placeholder="https://.../callback" />
      </SpAFormItem>
      <SpAFormItem name="logoutRedirectUri" label="注销回调" :rules="[{ required: true, whitespace: true, message: '请填写注销回调' }]">
        <SpAInput v-model:value="model.logoutRedirectUri" :max-length="500" placeholder="https://.../logout-callback" />
      </SpAFormItem>
    </SpAForm>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { ref, watch } from 'vue';
  import type { SelectOption } from '@sparkzxl/shared-types';
  import type { TenantBootstrapApplication } from '@/api/tenant';

  const props = defineProps<{ open: boolean; record?: TenantBootstrapApplication; appTypeOptions?: SelectOption[] }>();
  const emit = defineEmits<{
    'update:open': [value: boolean];
    'submit': [application: TenantBootstrapApplication];
  }>();

  const formRef = ref();
  const editing = ref(false);
  const empty = (): TenantBootstrapApplication => ({
    appType: '',
    appName: '',
    describe: '',
    appUrl: '',
    redirectUri: '',
    logoutRedirectUri: '',
  });
  const model = ref<TenantBootstrapApplication>(empty());
  const appTypeOptions = ref<SelectOption[]>(props.appTypeOptions || []);

  watch(
    () => props.appTypeOptions,
    (options) => {
      appTypeOptions.value = options || [];
    },
  );

  watch(
    () => props.open,
    (open) => {
      if (!open) return;
      editing.value = Boolean(props.record);
      model.value = props.record ? { ...props.record } : empty();
    },
  );

  const close = () => emit('update:open', false);

  const submit = async () => {
    try {
      await formRef.value?.validateFields();
    } catch {
      return;
    }
    emit('submit', { ...model.value });
    close();
  };
</script>

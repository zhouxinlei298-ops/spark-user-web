<template>
  <SpAModal
    v-model:open="modalVisible"
    centered
    :width="760"
    title="配置分发目标"
    ok-text="保存"
    cancel-text="取消"
    :confirm-loading="saving"
    @ok="handleBeforeOk"
    @cancel="handleClose"
  >
    <SpAForm ref="formRef" :model="form" :label-col="{ span: 5 }" :wrapper-col="{ span: 19 }" label-align="end">
      <SpAFormItem name="name" label="名称" :rules="[{ required: true, message: '请输入目标名称' }]">
        <SpAInput v-model:value="form.name" :max-length="128" />
      </SpAFormItem>
      <SpAFormItem name="serviceCode" label="消费服务" :rules="[{ required: true, message: '请选择消费服务' }]">
        <SpASelect v-model:value="form.serviceCode" :options="serviceOptions" />
      </SpAFormItem>
      <SpAFormItem name="namespaceId" label="命名空间">
        <SpASelect v-model:value="form.namespaceId" :options="namespaceOptions" allow-clear placeholder="公共命名空间" />
      </SpAFormItem>
      <SpAFormItem name="groupName" label="Group" :rules="[{ required: true, message: '请选择 Group' }]">
        <SpASelect v-model:value="form.groupName" :options="groupOptions" />
      </SpAFormItem>
      <SpAFormItem name="dataId" label="DataId" :rules="[{ required: true, message: '请输入 DataId' }]">
        <SpAInput v-model:value="form.dataId" :max-length="128" placeholder="apollo-oss-config.yaml" />
      </SpAFormItem>
      <SpAFormItem name="tenantScope" label="租户范围">
        <SpARadioGroup v-model:value="form.tenantScope" :options="tenantScopeOptions" @change="tenantScopeChanged" />
      </SpAFormItem>
      <SpAFormItem
        v-if="form.tenantScope === 'SELECTED'"
        name="tenantIds"
        label="指定租户"
        :rules="[{ required: true, type: 'array', min: 1, message: '请选择至少一个租户' }]"
      >
        <SpASelect v-model:value="form.tenantIds" mode="multiple" :options="tenantOptions" placeholder="请选择启用租户" />
      </SpAFormItem>
      <SpAFormItem name="configIds" label="挂载配置">
        <SpASelect v-model:value="form.configIds" mode="multiple" :options="configOptions" />
      </SpAFormItem>
      <SpAFormItem label="启用">
        <SpASwitch v-model:checked="form.enabled" />
      </SpAFormItem>
    </SpAForm>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, ref, watchEffect } from 'vue';
  import { message as Message } from 'antdv-next';
  import { saveTarget, type OssPublicationTarget, type OssStorageConfig, type OssTargetOptions } from '@/api/oss-storage';
  import { optionLabel, type OssDictionaryOptions } from '@/api/oss-dictionary';

  const props = defineProps({
    open: { type: Boolean, required: true },
    data: { type: Object as () => OssPublicationTarget | null, required: false, default: () => null },
    options: { type: Object as () => OssTargetOptions, required: true },
    configs: { type: Array as () => OssStorageConfig[], required: true },
    dictionary: { type: Object as () => OssDictionaryOptions, required: true },
  });
  const emit = defineEmits(['event']);
  const modalVisible = ref(props.open);
  const formRef = ref();
  const saving = ref(false);
  const empty = (): OssPublicationTarget => ({
    id: '',
    version: 0,
    name: '',
    namespaceId: '',
    groupName: 'DEFAULT_GROUP',
    dataId: '',
    serviceCode: '',
    tenantScope: 'ALL',
    tenantIds: [],
    configIds: [],
    enabled: true,
  });
  const form = ref<OssPublicationTarget>(empty());
  const serviceOptions = computed(() =>
    props.options.services.map((value) => ({
      value,
      label: optionLabel(props.dictionary.service, value),
    })),
  );
  const namespaceOptions = computed(() => props.options.namespaces.map((value) => ({ value, label: value || '公共命名空间' })));
  const groupOptions = computed(() => props.options.groups.map((value) => ({ value, label: value })));
  const configOptions = computed(() =>
    props.configs.map((item) => ({
      value: item.id,
      label: `${item.name}（${optionLabel(props.dictionary.purpose, item.purpose)} · ${item.clientId}）`,
    })),
  );
  const tenantOptions = computed(() => props.options.tenants.map((value) => ({ value, label: value })));
  const tenantScopeOptions = [
    { label: '全部租户', value: 'ALL' },
    { label: '指定租户', value: 'SELECTED' },
  ];

  function tenantScopeChanged() {
    if (form.value.tenantScope === 'ALL') form.value.tenantIds = [];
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
      const tenantIds = form.value.tenantScope === 'ALL' ? [] : [...form.value.tenantIds];
      const receipt = await saveTarget({ ...form.value, tenantIds });
      Message.success(receipt?.targets?.length ? '目标已保存，发布任务已入队' : '目标已保存');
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
      form.value = {
        ...empty(),
        ...(props.data || {}),
        tenantIds: [...(props.data?.tenantIds || [])],
        configIds: [...(props.data?.configIds || [])],
      };
    }
  });
</script>

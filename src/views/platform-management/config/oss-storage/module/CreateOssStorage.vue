<template>
  <SpAModal
    v-model:open="modalVisible"
    centered
    :width="1000"
    :styles="{ body: { maxHeight: 'min(640px, calc(100dvh - 180px))', overflowY: 'auto' } }"
    :title="isEdit ? '编辑存储配置' : '新增存储配置'"
    ok-text="保存"
    cancel-text="取消"
    :confirm-loading="saving"
    @ok="handleBeforeOk"
    @cancel="handleClose"
  >
    <SpAForm ref="formRef" :model="form" layout="vertical" label-align="end">
      <SpARow :gutter="24">
        <SpACol :xs="24" :md="12">
          <SpAFormItem name="name" label="配置名称" :rules="[{ required: true, whitespace: true, message: '请输入配置名称' }]">
            <SpAInput v-model:value="form.name" :max-length="128" allow-clear placeholder="如 业务附件默认存储" />
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem label="客户端编码">
            <SpAInput :value="isEdit ? form.clientId : '保存后由服务端生成'" disabled />
            <template #extra>客户端编码是全局OSS目标标识，不是租户ID；创建后不可修改。</template>
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem name="purpose" label="用途" :rules="[{ required: true, message: '请选择用途' }]">
            <SpASelect v-model:value="form.purpose" :options="purposeOptions" :disabled="isEdit" />
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem name="clientType" label="供应商类型" :rules="[{ required: true, message: '请选择供应商类型' }]">
            <SpASelect v-model:value="form.clientType" :options="clientTypeOptions" />
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem name="endpoint" label="Endpoint" :rules="[{ required: true, whitespace: true, message: '请输入供应商地址' }]">
            <SpAInput v-model:value="form.endpoint" placeholder="https://oss.example.test" />
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem name="bucketName" label="Bucket" :rules="[{ required: true, whitespace: true, message: '请输入桶名称' }]">
            <SpAInput v-model:value="form.bucketName" :max-length="63" placeholder="private-bucket" />
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem name="objectPrefix" label="对象前缀">
            <SpAInput v-model:value="form.objectPrefix" placeholder="files/" />
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem name="region" label="Region">
            <SpAInput v-model:value="form.region" :max-length="64" placeholder="留空表示供应商默认值" />
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem name="domain" label="访问域名">
            <SpAInput v-model:value="form.domain" placeholder="https://download.example.test" />
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem
            name="fileFormat"
            label="格式白名单"
            :rules="[{ required: form.writeEnabled, type: 'array', min: 1, message: '允许新写时请选择至少一种文件格式' }]"
          >
            <SpASelect v-model:value="form.fileFormat" mode="tags" :options="formatOptions" placeholder="如 pdf、png" />
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem name="uploadTransfer" label="上传传输方式">
            <SpASelect v-model:value="form.uploadTransfer" :options="uploadTransferOptions" />
            <template #extra>内网 Endpoint 自动走服务端中转；直传仅公网 Endpoint 可用。</template>
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem
            name="accessKey"
            label="服务账号标识"
            :rules="[{ required: credentialsRequired || !!form.secretKey, whitespace: true, message: '请输入服务账号标识' }]"
          >
            <SpAInput
              v-model:value="form.accessKey"
              autocomplete="off"
              :placeholder="credentialsRequired ? '请输入服务账号标识' : '留空表示沿用已保存凭据'"
            />
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem
            name="secretKey"
            label="服务账号密钥"
            :rules="[{ required: credentialsRequired || !!form.accessKey, whitespace: true, message: '请输入服务账号密钥' }]"
          >
            <SpAInputPassword v-model:value="form.secretKey" autocomplete="new-password" placeholder="与账号标识成对填写" />
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem label="新写">
            <SpASwitch v-model:checked="form.writeEnabled" checked-children="允许" un-checked-children="停止" />
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem label="历史读取">
            <SpASwitch v-model:checked="form.readEnabled" checked-children="允许" un-checked-children="禁止" />
          </SpAFormItem>
        </SpACol>
        <SpACol :xs="24" :md="12">
          <SpAFormItem label="退役">
            <SpASwitch v-model:checked="form.retired" checked-children="退役" un-checked-children="可用" />
          </SpAFormItem>
        </SpACol>
      </SpARow>
    </SpAForm>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';
  import { message as Message } from 'antdv-next';
  import {
    OSS_UPLOAD_TRANSFER_OPTIONS,
    save,
    update,
    type OssPurpose,
    type OssStorageConfigSave,
  } from '@/api/oss-storage';
  import { toValueOptions, type OssDictionaryOptions } from '@/api/oss-dictionary';

  type StorageForm = OssStorageConfigSave & {
    id?: string;
    credentialsConfigured?: boolean;
  };

  const props = defineProps({
    open: { type: Boolean, required: true },
    data: { type: Object as () => StorageForm | null, required: false, default: () => null },
    dictionary: { type: Object as () => OssDictionaryOptions, required: true },
  });
  const emit = defineEmits(['event']);

  const modalVisible = ref(props.open);
  const formRef = ref();
  const saving = ref(false);
  const documentFileFormats = ['pdf', 'doc', 'docx', 'xls', 'xlsx'];
  const empty = (): StorageForm => ({
    name: '',
    purpose: 'BUSINESS_ATTACHMENT',
    clientType: '',
    endpoint: '',
    region: '',
    domain: '',
    bucketName: '',
    objectPrefix: '',
    writeEnabled: true,
    readEnabled: true,
    retired: false,
    fileFormat: [],
    uploadTransfer: 'auto',
  });
  const form = ref<StorageForm>(empty());
  const isEdit = computed(() => !!form.value.id);
  const credentialsRequired = computed(() => !isEdit.value || !form.value.credentialsConfigured);
  const purposeOptions = computed(() => toValueOptions(props.dictionary.purpose));
  const clientTypeOptions = computed(() => toValueOptions(props.dictionary.clientType));
  const formatOptions = [...documentFileFormats, 'jpg', 'jpeg', 'png', 'gif'].map((value) => ({ value, label: value }));
  const uploadTransferOptions = OSS_UPLOAD_TRANSFER_OPTIONS;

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
    if (!!form.value.accessKey !== !!form.value.secretKey) {
      Message.warning('轮换凭据需要同时填写账号标识和密钥');
      return;
    }
    saving.value = true;
    try {
      const payload = { ...form.value };
      delete payload.clientId;
      delete payload.credentialsConfigured;
      // 地址类字段去除首尾空白，避免粘贴带入空格/换行触发后端「存储地址非法」。
      payload.endpoint = payload.endpoint?.trim();
      payload.domain = payload.domain?.trim();
      payload.region = payload.region?.trim();
      if (!payload.accessKey && !payload.secretKey) {
        delete payload.accessKey;
        delete payload.secretKey;
      }
      const receipt = form.value.id ? await update(payload as any) : await save(payload);
      const targetCount = receipt?.targets?.length || 0;
      Message.success(targetCount ? `保存成功，${targetCount} 个发布任务已入队` : '保存成功');
      modalVisible.value = false;
      emit('event', 'close');
      emit('event', 'success');
    } catch {
      // 请求层负责展示后端错误。
    } finally {
      saving.value = false;
    }
  }

  watch(
    [() => props.open, () => props.data],
    () => {
      modalVisible.value = props.open;
      if (props.open) {
        form.value = {
          ...empty(),
          ...(props.data || {}),
          fileFormat: [...(props.data?.fileFormat || [])],
          uploadTransfer: props.data?.uploadTransfer || 'auto',
        };
        if (!form.value.id) {
          form.value.purpose = (purposeOptions.value[0]?.value || form.value.purpose) as OssPurpose;
          form.value.clientType ||= String(clientTypeOptions.value[0]?.value || '');
        }
      }
    },
    { immediate: true },
  );
</script>

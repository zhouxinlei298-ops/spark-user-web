<template>
  <SpAModal
    v-model:open="modalVisible"
    :width="820"
    title="新建应用"
    ok-text="提交"
    cancel-text="关闭"
    @ok="handleBeforeOk"
    @cancel="handleClose"
  >
    <SpAForm ref="formRef" :model="formModel" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" label-align="end">
      <SpARow :gutter="16">
        <SpACol :span="12">
          <SpAFormItem
            name="appType"
            label="应用类型"
            required
            :rules="[{ required: true, message: '请选择应用类型' }]"
            :label-col="{ span: 12 }"
            :wrapper-col="{ span: 12 }"
          >
            <SpASelect v-model:value="formModel.appType" :options="appTypeOptions" placeholder="请选择应用类型" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="appName" label="应用名称" required :label-col="{ span: 12 }" :wrapper-col="{ span: 12 }">
            <SpAInput v-model:value="formModel.appName" placeholder="请输入应用名称" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem
            name="appId"
            label="应用标识（Client ID）"
            :rules="[{ validator: validateAppId }]"
            extra="留空自动生成；填写后全平台唯一，删除后不释放，创建后不可修改。"
            :label-col="{ span: 12 }"
            :wrapper-col="{ span: 12 }"
          >
            <SpAInput v-model:value="formModel.appId" :max-length="64" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="12">
          <SpAFormItem name="icon" label="应用图标" :label-col="{ span: 12 }" :wrapper-col="{ span: 12 }">
            <SpFileUpload
              v-model="formModel.icon"
              :action="PUBLIC_ASSET_UPLOAD_ACTION"
              :data="{ type: 'ICON' }"
              :response-contract="publicAssetResponseContract"
              value-format="url"
              replace
              list-type="picture"
              accept=".png,.jpg,.jpeg"
              :limit="1"
            />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="24">
          <SpAFormItem name="appUrl" label="应用地址" required>
            <SpAInput v-model:value="formModel.appUrl" placeholder="请输入应用地址" allow-clear />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="24">
          <SpAFormItem name="describe" label="应用简介">
            <SpATextarea
              v-model:value="formModel.describe"
              :max-length="4000"
              allow-clear
              show-count
              :auto-size="{
                minRows: 1,
                maxRows: 4,
              }"
              placeholder="请输入应用简介"
            />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="24">
          <SpAFormItem
            name="redirectUri"
            label="登录回调"
            :required="requiresLoginCallback"
            :rules="[{ validator: validateLoginCallback }]"
            :extra="requiresLoginCallback ? '公共客户端授权码流程必填。' : '服务端应用可留空；填写后启用授权码模式。'"
          >
            <SpATextarea v-model:value="formModel.redirectUri" placeholder="每行一个实际服务端回调地址；不从首页自动复制" />
          </SpAFormItem>
          <SpAFormItem
            name="logoutRedirectUri"
            label="注销回调"
            :rules="[{ validator: validateLogoutCallback }]"
            extra="可选；服务端应用必须先配置登录回调。"
          >
            <SpATextarea v-model:value="formModel.logoutRedirectUri" placeholder="每行一个退出回调地址" />
          </SpAFormItem>
        </SpACol>
      </SpARow>
    </SpAForm>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { message as Message } from 'antdv-next';
  import { SpFileUpload } from '@/components/registry/sp-components';
  import { PUBLIC_ASSET_UPLOAD_ACTION, publicAssetResponseContract } from '@/utils/file-upload';
  import { listDictOptionsByDataTypes, type SelectOption } from '@/api/dict';
  import { save } from '@/api/application';
  import { applicationIdError } from '@/utils/application-id';
  import { createIdempotencyKey } from './client-protocol';

  const validateAppId = async (_rule: unknown, value: unknown) => {
    const error = applicationIdError(value);
    if (error) throw new Error(error);
  };

  const props = defineProps({
    open: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    data: {
      type: Object,
      required: true,
      default: () => null,
    },
  });

  const emit = defineEmits(['event']);
  const modalVisible = ref(props.open);
  const formRef = ref();
  const idempotencyKey = ref('');
  const modalSize = ref({
    modalWith: '800px',
    modalHeight: '500px',
  });
  const modalWith = () => {
    const { innerWidth, innerHeight } = window;
    let computeWith: string = `${innerWidth * 0.6}px`;
    if (innerWidth > 1000) {
      computeWith = `1000px`;
    }
    let computeHeight: string = `${innerHeight * 0.4}px`;
    if (innerHeight > 500) {
      computeHeight = `500px`;
    }
    modalSize.value = {
      modalWith: computeWith,
      modalHeight: computeHeight,
    };
  };
  modalWith();
  const formModel = ref({
    appId: '',
    appName: '',
    appUrl: '',
    redirectUri: '',
    logoutRedirectUri: '',
    icon: '',
    appType: '',
    describe: '',
  });
  const appTypeOptions = ref<SelectOption[]>([]);
  const isServerApplication = computed(() => formModel.value.appType === 'server');
  const requiresLoginCallback = computed(() => !isServerApplication.value);

  const validateLoginCallback = async (_rule: unknown, value: unknown) => {
    if (requiresLoginCallback.value && !String(value || '').trim()) {
      throw new Error('公共客户端必须配置登录回调');
    }
  };

  const validateLogoutCallback = async (_rule: unknown, value: unknown) => {
    if (isServerApplication.value && String(value || '').trim() && !String(formModel.value.redirectUri || '').trim()) {
      throw new Error('服务端应用配置注销回调时必须同时配置登录回调');
    }
  };

  const fetchAppTypeData = async () => {
    const optionMap = await listDictOptionsByDataTypes(['applicationType']);
    appTypeOptions.value = optionMap.applicationType || [];
  };
  const reset = () => {
    formModel.value = {
      appId: '',
      appName: '',
      appUrl: '',
      redirectUri: '',
      logoutRedirectUri: '',
      icon: '',
      appType: '',
      describe: '',
    };
    appTypeOptions.value = [];
  };
  const handleClose = () => {
    emit('event', 'close');
    reset();
  };
  const handleBeforeOk = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 校验失败则 reject；用 try/catch 判定，避免把「校验通过」当成失败。
    try {
      await formRef.value?.validate();
    } catch {
      // 表单校验失败由 Antd Form 展示字段错误。
      return;
    }
    const submitData = {
      ...formModel.value,
      appId: formModel.value.appId.trim() || undefined,
      icon: formModel.value.icon || undefined,
    };
    if (submitData.appType === '') {
      Message.error('应用类型为空');
      return;
    }
    const result = await save(submitData, idempotencyKey.value);
    if (result) {
      Message.success('操作成功');
      reset();
      emit('event', 'search');
      modalVisible.value = false;
    } else {
      Message.error('操作失败');
    }
  };
  const initFormModal = (data: boolean) => {
    modalVisible.value = data;
    if (data) {
      idempotencyKey.value = createIdempotencyKey();
      fetchAppTypeData();
    }
  };
  watchEffect(() => {
    // 在这里，你可以访问watchedValue的最新值
    initFormModal(props.open);
  });
</script>

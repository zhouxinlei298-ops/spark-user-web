<template>
  <div class="email-page">
    <SpAlert type="info" :show-icon="true" title="密码仅可写入或轮换，加载配置时不会读取或回显。" />

    <SpASpin :spinning="Boolean(loading)" style="display: block">
      <SpAForm ref="formRef" :model="form" layout="vertical" class="email-form">
        <div class="form-grid">
          <SpAFormItem name="smtpHost" label="SMTP 地址" :rules="[{ required: true, message: '请输入 SMTP 地址' }]">
            <SpAInput v-model:value="form.smtpHost" placeholder="smtp.example.com" />
          </SpAFormItem>
          <SpAFormItem
            name="smtpPort"
            label="SMTP 端口"
            :rules="[{ required: true, type: 'number', min: 1, max: 65535, message: '请输入 1 到 65535 的端口' }]"
          >
            <SpAInputNumber v-model:value="form.smtpPort" :min="1" :max="65535" />
          </SpAFormItem>
        </div>
        <div class="form-grid">
          <SpAFormItem name="username" label="SMTP 账号" :rules="[{ required: true, message: '请输入 SMTP 账号' }]">
            <SpAInput v-model:value="form.username" autocomplete="off" />
          </SpAFormItem>
          <SpAFormItem name="password" :label="configId ? '新 SMTP 密码' : 'SMTP 密码'">
            <SpAInputPassword
              v-model:value="form.password"
              :placeholder="configId ? '留空则保持现有密码' : '请输入 SMTP 密码'"
              autocomplete="new-password"
            />
          </SpAFormItem>
        </div>
        <div class="form-grid">
          <SpAFormItem name="encryption" label="传输加密" :rules="[{ required: true, message: '请选择传输加密方式' }]">
            <SpASelect v-model:value="form.encryption" :options="encryptionOptions" />
          </SpAFormItem>
          <SpAFormItem
            name="fromAddress"
            label="发件人地址"
            :rules="[{ required: true, type: 'email', message: '请输入有效的发件人地址' }]"
          >
            <SpAInput v-model:value="form.fromAddress" placeholder="no-reply@example.com" />
          </SpAFormItem>
        </div>
        <SpAFormItem name="enabled" label="状态">
          <SpASwitch v-model:checked="form.enabled" checked-children="启用" un-checked-children="停用" />
        </SpAFormItem>
      </SpAForm>
    </SpASpin>

    <div class="modal-actions">
      <SpAPopconfirm
        v-if="configId"
        title="删除后将不能再使用该租户的 Email MFA，是否继续？"
        :ok-button-props="DANGER_OK_BUTTON_PROPS"
        ok-text="删除配置"
        @confirm="remove"
      >
        <SpAButton danger>删除配置</SpAButton>
      </SpAPopconfirm>
      <SpASpace>
        <SpAButton @click="goOverview">取消</SpAButton>
        <SpAButton type="primary" :loading="saving" @click="save">保存</SpAButton>
      </SpASpace>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { onMounted, reactive, ref } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { useRouter } from 'vue-router';
  import { message as Message } from 'antdv-next';
  import {
    deleteTenantEmailConfig,
    listTenantEmailConfigs,
    saveTenantEmailConfig,
    updateTenantEmailConfig,
    type TenantEmailConfigRequest,
  } from '@/api/tenant';

  const router = useRouter();
  const formRef = ref();
  const loading = ref(false);
  const saving = ref(false);
  const configId = ref<number>();
  const encryptionOptions = [
    { label: 'STARTTLS', value: 'TLS' },
    { label: 'SSL/TLS', value: 'SSL' },
    { label: '不加密', value: 'NONE' },
  ];
  const form = reactive<TenantEmailConfigRequest>({
    smtpHost: '',
    smtpPort: 587,
    username: '',
    password: '',
    encryption: 'TLS',
    fromAddress: '',
    enabled: false,
  });

  const resetForm = () => {
    configId.value = undefined;
    form.smtpHost = '';
    form.smtpPort = 587;
    form.username = '';
    form.password = '';
    form.encryption = 'TLS';
    form.fromAddress = '';
    form.enabled = false;
  };

  const load = async () => {
    loading.value = true;
    try {
      resetForm();
      const config = (await listTenantEmailConfigs())[0];
      if (!config) return;
      configId.value = config.id;
      form.smtpHost = config.smtpHost;
      form.smtpPort = config.smtpPort;
      form.username = config.username;
      form.encryption = config.encryption;
      form.fromAddress = config.fromAddress;
      form.enabled = config.enabled;
    } finally {
      loading.value = false;
    }
  };

  const save = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 必须用 try/catch 判断校验失败，不能以返回值真假作判断。
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    if (!configId.value && !form.password?.trim()) {
      Message.warning('新建配置时必须输入 SMTP 密码');
      return;
    }
    saving.value = true;
    try {
      const request = { ...form, id: configId.value };
      if (!request.password?.trim()) delete request.password;
      const action = configId.value ? updateTenantEmailConfig : saveTenantEmailConfig;
      await action(request);
      Message.success('邮件 SMTP 配置已保存');
      await load();
    } finally {
      saving.value = false;
    }
  };

  const remove = async () => {
    if (!configId.value) return;
    await deleteTenantEmailConfig(configId.value);
    Message.success('邮件 SMTP 配置已删除');
    await load();
  };

  const goOverview = () => {
    router.push({ name: 'TenantSettingsOverview' });
  };

  onMounted(load);
</script>

<style scoped lang="less">
  .email-form {
    margin-top: 16px;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .modal-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
    margin-top: 20px;
  }

  @media (max-width: 640px) {
    .form-grid {
      grid-template-columns: 1fr;
      gap: 0;
    }
  }
</style>

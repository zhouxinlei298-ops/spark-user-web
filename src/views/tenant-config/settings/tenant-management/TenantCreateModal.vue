<template>
  <SpAModal
    :open="open"
    title="新建租户"
    width="760px"
    :confirm-loading="saving"
    :mask-closable="false"
    :unmount-on-close="true"
    @cancel="handleClose"
    @update:open="$emit('update:open', $event)"
  >
    <SpASteps type="panel" size="small" :current="current" :items="stepItems" @change="handleStepChange" />

    <SpAForm ref="formRef" class="tenant-bootstrap-form" :model="form" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
      <TenantBasicInfoStep v-if="current === 0" :form="form" />
      <TenantAdminStep v-else-if="current === 1" :form="form" />
      <TenantApplicationStep v-else-if="current === 2" :form="form" />
      <TenantOssStep
        v-else-if="current === 3"
        :form="form"
        :oss-mode-options="ossModeOptions"
        :platform-options="platformOptions"
        :selectable-options="selectableOptions"
      />
      <TenantPreviewStep v-else :previewing="previewing" :preview="preview" />
    </SpAForm>

    <SpAlert
      v-if="current === LAST_STEP && submitError"
      type="error"
      show-icon
      :message="submitError"
      class="tenant-bootstrap-submit-error"
    />

    <template #footer>
      <SpASpace size="middle" class="footer-actions">
        <SpAButton :disabled="current <= 0 || saving || previewing" @click="onPrev">上一步</SpAButton>
        <SpAButton v-if="current < LAST_STEP" color="primary" variant="solid" :loading="current === 3 && previewing" @click="onNext">
          下一步
        </SpAButton>
        <SpAButton v-else color="primary" variant="solid" :loading="saving" @click="handleSubmit">创建租户</SpAButton>
      </SpASpace>
    </template>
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
  import { computed, provide, ref, watchEffect } from 'vue';
  import { message as Message } from 'antdv-next';
  import {
    bootstrapTenant,
    getBootstrapDefault,
    getOssBootstrapOptions,
    previewBootstrap,
    type TenantBootstrapDefault,
    type TenantBootstrapPreview,
    type TenantOssBindingOption,
  } from '@/api/tenant';
  import { SENSITIVE_OPERATION_SCENES } from '@/api/sensitive-operation';
  import MfaVerifyModal from '@/components/MfaVerifyModal/index.vue';
  import { useMfaAction } from '@/composables/useMfaAction';
  import { createIdempotencyKey } from '@/views/tenant-config/application/application-list/module/client-protocol';
  import TenantAdminStep from './steps/TenantAdminStep.vue';
  import TenantApplicationStep from './steps/TenantApplicationStep.vue';
  import TenantBasicInfoStep from './steps/TenantBasicInfoStep.vue';
  import TenantOssStep from './steps/TenantOssStep.vue';
  import TenantPreviewStep from './steps/TenantPreviewStep.vue';
  import { type TenantBootstrapForm } from './types';

  const mfa = useMfaAction();

  const LAST_STEP = 4;
  const props = defineProps<{ open: boolean }>();
  const emit = defineEmits(['update:open', 'success']);

  const formRef = ref();
  const idempotencyKey = ref('');
  const current = ref(0);
  const saving = ref(false);
  const previewing = ref(false);
  const submitError = ref('');
  const defaultPlan = ref<TenantBootstrapDefault>();
  const preview = ref<TenantBootstrapPreview>();
  const options = ref<{
    platformDefaults: TenantOssBindingOption[];
    selectableBindings: TenantOssBindingOption[];
  }>({ platformDefaults: [], selectableBindings: [] });

  const emptyForm = (): TenantBootstrapForm => ({
    tenantId: '',
    name: '',
    contact: '',
    phoneNumber: '',
    expirationDateTime: undefined,
    status: true,
    adminUsername: 'admin',
    adminPassword: '',
    applications: [],
    ossMode: 'DISABLED',
    platformBinding: '',
    selectedBindings: [],
  });

  const form = ref(emptyForm());
  const TENANT_FORM_KEY = 'tenantBootstrapForm';
  provide(TENANT_FORM_KEY, form.value);
  const stepItems = [
    { key: 'tenant', title: '租户信息', content: '设置基础资料' },
    { key: 'admin', title: '管理员', content: '设置初始化账号' },
    { key: 'applications', title: '应用', content: '设置环境地址' },
    { key: 'oss', title: 'OSS', content: '选择存储授权' },
    { key: 'preview', title: '预览', content: '确认后创建' },
  ];
  const ossModeOptions = [
    { label: '不启用', value: 'DISABLED' },
    { label: '平台默认', value: 'PLATFORM' },
    { label: '指定配置', value: 'SELECTED' },
  ];

  const bindingKey = (item: TenantOssBindingOption) => `${item.serviceCode}|${item.purpose}|${item.configId}|${item.targetId}`;

  const toOption = (item: TenantOssBindingOption) => ({
    value: bindingKey(item),
    label: `${item.configName} · ${item.purpose} · ${item.serviceCode} · ${item.tenantScope === 'ALL' ? '全部租户' : '指定租户'}`,
  });

  const platformOptions = computed(() => options.value.platformDefaults.map(toOption));
  const selectableOptions = computed(() => options.value.selectableBindings.map(toOption));
  const bindingByKeys = computed(() => {
    const result = new Map<string, TenantOssBindingOption>();
    [...options.value.platformDefaults, ...options.value.selectableBindings].forEach((item) => result.set(bindingKey(item), item));
    return result;
  });

  const buildBindings = () => {
    let keys: string[] = form.value.selectedBindings;
    if (form.value.ossMode === 'PLATFORM') {
      keys = form.value.platformBinding ? [form.value.platformBinding] : [];
    }
    return keys.map((key) => {
      const item = bindingByKeys.value.get(key);
      if (!item) throw new Error('OSS配置选项已变化');
      // configId/targetId 是 19 位 Long：oss-options 以字符串下发（防 JS 精度丢失），
      // 这里必须原样透传；Number() 会把 >2^53 的 id 四舍五入成另一个数（002 演练 F-4）。
      return {
        serviceCode: item.serviceCode,
        purpose: item.purpose,
        configId: item.configId,
        targetId: item.targetId,
        enabled: true,
      };
    });
  };

  const buildRequest = () => ({
    tenantId: form.value.tenantId || undefined,
    name: form.value.name,
    contact: form.value.contact || undefined,
    phoneNumber: form.value.phoneNumber || undefined,
    expirationDateTime: form.value.expirationDateTime,
    status: form.value.status,
    admin: {
      username: form.value.adminUsername,
      password: form.value.adminPassword,
    },
    applications: form.value.applications,
    oss: {
      enabled: form.value.ossMode !== 'DISABLED',
      bindings: form.value.ossMode === 'DISABLED' ? [] : buildBindings(),
    },
  });

  const validateStep = async (step: number) => {
    try {
      if (step === 0) await formRef.value?.validateFields(['name']);
      if (step === 1) await formRef.value?.validateFields(['adminUsername', 'adminPassword']);
      if (step === 2) {
        if (!form.value.applications.length) {
          Message.error('请至少添加一个应用');
          return false;
        }
        const invalid = form.value.applications.some(
          (item) =>
            !item.appName?.trim() ||
            !item.appType?.trim() ||
            !item.appUrl?.trim() ||
            !item.redirectUri?.trim() ||
            !item.logoutRedirectUri?.trim(),
        );
        if (invalid) {
          Message.error('请完善应用信息');
          return false;
        }
        const types = form.value.applications.map((item) => item.appType);
        if (new Set(types).size !== types.length) {
          Message.error('应用类型不可重复');
          return false;
        }
      }
      if (step === 3) {
        if (form.value.ossMode === 'PLATFORM' && !form.value.platformBinding) {
          Message.error('请选择平台默认授权');
          return false;
        }
        if (form.value.ossMode === 'SELECTED' && !form.value.selectedBindings.length) {
          Message.error('请选择至少一项存储授权');
          return false;
        }
      }
      return true;
    } catch {
      return false;
    }
  };

  const handleClose = () => {
    current.value = 0;
    preview.value = undefined;
    submitError.value = '';
    Object.assign(form.value, emptyForm());
    idempotencyKey.value = createIdempotencyKey();
    emit('update:open', false);
  };

  const handleStepChange = async (step: number) => {
    if (step > current.value) {
      Message.info('请使用下一步完成校验');
      return;
    }
    current.value = step;
  };

  const onPrev = () => {
    current.value = Math.max(0, current.value - 1);
  };

  const onNext = async () => {
    if (!(await validateStep(current.value))) return;
    if (current.value === 3) {
      previewing.value = true;
      preview.value = undefined;
      try {
        // 预览与提交必须共享同一键：先写回 ref，避免兜底分支产生键分裂（002 评审 Low-3）
        if (!idempotencyKey.value) {
          idempotencyKey.value = createIdempotencyKey();
        }
        preview.value = await previewBootstrap(buildRequest(), idempotencyKey.value);
        current.value = LAST_STEP;
      } catch {
        // 请求层负责展示后端错误。
      } finally {
        previewing.value = false;
      }
      return;
    }
    current.value = Math.min(LAST_STEP, current.value + 1);
  };

  const handleSubmit = async () => {
    // 提交前按步骤回放校验，避免直接停留在预览页时绕过必填项。
    const failedStep = await (async () => {
      if (!(await validateStep(0))) return 0;
      if (!(await validateStep(1))) return 1;
      if (!(await validateStep(2))) return 2;
      if (!(await validateStep(3))) return 3;
      return -1;
    })();
    if (failedStep >= 0) {
      current.value = failedStep;
      return;
    }
    saving.value = true;
    try {
      submitError.value = '';
      const request = buildRequest();
      const requestKey = idempotencyKey.value || createIdempotencyKey();
      idempotencyKey.value = requestKey;
      // 051 M2：租户聚合初始化属敏感操作——tenantId 空时服务端生成，哈希引用回退租户名。
      const reference = request.tenantId || request.name;
      const mfaParams: Record<string, string> = { name: request.name };
      mfaParams.requestKey = requestKey;
      if (request.tenantId) {
        mfaParams.tenantId = request.tenantId;
      }
      const created = await mfa.runWithMfa<boolean>({
        scene: SENSITIVE_OPERATION_SCENES.TENANT_BOOTSTRAP,
        operationReference: reference,
        params: mfaParams,
        action: () => bootstrapTenant(request, requestKey),
      });
      if (created === undefined) {
        // 弹窗取消/步进失败：不执行成功分支。
        // 敏感操作开关关闭（DISABLED 豁免）时执行失败：弹窗从未打开，failed 态无处呈现——
        // 汇总为预览页持久提示，避免静默失败不可感知（2026-12-29 演练 P2）。
        if (!mfa.flow.visible && mfa.flow.phase === 'failed') {
          submitError.value = mfa.flow.businessErrorText || '租户创建失败，请检查配置后重试';
        }
        return;
      }
      Message.success('租户初始化成功');
      emit('success');
      handleClose();
    } catch (error) {
      // MFA 弹窗状态机承担步进层错误呈现；其余后端错误在此持久化到预览页，
      // 避免请求层 toast 一闪而过导致失败不可感知（2026-12-29 演练 P2）。
      const envelope = (error as { data?: { message?: string; errorMessage?: string } } | undefined)?.data;
      submitError.value = envelope?.errorMessage || envelope?.message || '租户创建失败，请检查配置后重试';
    } finally {
      saving.value = false;
    }
  };

  watchEffect(async () => {
    if (!props.open) return;
    Object.assign(form.value, emptyForm());
    idempotencyKey.value = createIdempotencyKey();
    preview.value = undefined;
    current.value = 0;
    try {
      const [bootstrapDefault, ossOptions] = await Promise.all([getBootstrapDefault(), getOssBootstrapOptions()]);
      defaultPlan.value = bootstrapDefault;
      options.value = ossOptions;
      form.value.adminUsername = bootstrapDefault.adminUsername;
      form.value.applications = bootstrapDefault.applications.map((item) => ({
        ...item,
        appName: '',
        describe: '',
        appUrl: '',
        redirectUri: '',
        logoutRedirectUri: '',
      }));
      if (ossOptions.platformDefaults.length) {
        form.value.ossMode = 'PLATFORM';
        form.value.platformBinding = bindingKey(ossOptions.platformDefaults[0]);
      }
    } catch {
      Message.error('加载租户初始化模板失败');
    }
  });
</script>

<style scoped lang="less">
  .tenant-bootstrap-form {
    min-height: 300px;
    padding-top: 20px;
  }

  .tenant-bootstrap-submit-error {
    margin-bottom: 16px;
  }

  .application-toolbar {
    margin-bottom: 8px;
  }

  .callback-cell {
    width: 100%;
  }

  .mb-4 {
    margin-bottom: 16px;
  }

  .section-title {
    margin: 18px 0 10px;
  }

  .preview-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;

    .preview-url {
      color: rgba(0, 0, 0, 62%);
      word-break: break-all;
    }
  }

  .footer-actions {
    display: flex;
    justify-content: flex-end;
    width: 100%;
  }
</style>

<style scoped>
  .application-card {
    margin-bottom: 16px;
  }
  .callback-row {
    display: flex;
    gap: 8px;
    margin-bottom: 8px;
  }
</style>

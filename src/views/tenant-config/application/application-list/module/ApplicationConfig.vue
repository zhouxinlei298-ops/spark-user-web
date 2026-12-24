<template>
  <SpASpace class="application-space-auto" orientation="vertical" style="width: 100%">
    <SpATabs v-if="showEndpoints" v-model:active-key="activeTab" :items="configTabs">
      <template #contentRender="{ item }">
        <template v-if="item.key === 'basic'">
          <SpACard
            variant="borderless"
            :styles="{ header: { height: '50px', border: 0 }, body: { padding: '10px 20px 20px' } }"
            title="基本信息"
          >
            <template #extra>
              <SpAButton type="primary" :loading="saving" @click="save">
                <template #icon><SpIcon name="icon-save" /></template>
                保存基本信息
              </SpAButton>
            </template>
            <SpAForm ref="formRef" :model="formModel" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" label-align="end">
              <SpARow :gutter="16">
                <SpACol :span="12">
                  <SpAFormItem name="appType" label="应用类型">
                    <SpAInput v-model:value="formModel.appTypeName" placeholder="请选择应用类型" disabled />
                  </SpAFormItem>
                </SpACol>
                <SpACol :span="12">
                  <SpAFormItem name="status" label="应用状态">
                    <SpASwitch v-model:checked="formModel.status" checked-children="启用" un-checked-children="禁用" />
                  </SpAFormItem>
                </SpACol>
                <SpACol :span="12">
                  <SpAFormItem name="appName" label="应用名称">
                    <SpAInput v-model:value="formModel.appName" placeholder="请输入应用名称" />
                  </SpAFormItem>
                </SpACol>
                <SpACol :span="12">
                  <SpAFormItem name="icon" label="应用图标" required>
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
                <SpACol :span="12">
                  <SpAFormItem name="appUrl" label="应用地址">
                    <SpAInput v-model:value="formModel.appUrl" placeholder="请输入应用地址" />
                  </SpAFormItem>
                </SpACol>
                <SpACol :span="12">
                  <SpAFormItem name="describe" label="应用简介">
                    <SpATextarea
                      v-model:value="formModel.describe"
                      :max-length="4000"
                      allow-clear
                      show-count
                      placeholder="请输入应用简介"
                    />
                  </SpAFormItem>
                </SpACol>
              </SpARow>
            </SpAForm>
          </SpACard>
        </template>
        <template v-else-if="item.key === 'tenant'">
          <SpACard
            v-if="showEndpoints"
            variant="borderless"
            :styles="{ header: { height: '50px', border: 0 }, body: { padding: '10px 20px 20px' } }"
            title="租户认证页面（只读）"
          >
            <SpADescriptions
              :column="1"
              :align="{ label: 'left' }"
              size="middle"
              layout="horizontal"
              :styles="{ label: { width: '140px' } }"
            >
              <SpADescriptionsItem v-for="field in tenantEndpointFields" :key="field.key" :label="field.label">
                <EndpointValue :value="displayUrl(endpointFormModel?.[field.key])" />
              </SpADescriptionsItem>
            </SpADescriptions>
          </SpACard>
        </template>
        <template v-else>
          <SpACard
            v-if="showEndpoints"
            variant="borderless"
            :styles="{ header: { height: '50px', border: 0 }, body: { padding: '10px 20px 20px' } }"
            title="OAuth/OIDC 协议端点（只读）"
          >
            <SpADescriptions
              :column="1"
              :align="{ label: 'left' }"
              size="middle"
              layout="horizontal"
              :styles="{ label: { width: '150px' } }"
            >
              <SpADescriptionsItem label="App ID">
                <EndpointValue :value="formModel.appId || '未初始化'" />
              </SpADescriptionsItem>
              <SpADescriptionsItem label="App Secret">
                <SpCopyText v-if="formModel.appSecret" :text="formModel.appSecret" masked mask-type="secret" />
                <span v-else>未配置</span>
              </SpADescriptionsItem>
              <SpADescriptionsItem v-for="field in protocolEndpointFields" :key="field.key" :label="field.label">
                <EndpointValue
                  v-if="field.link && isHttpUrl(endpointFormModel?.[field.key])"
                  as-link
                  :href="endpointFormModel?.[field.key]"
                  @jump="jumpUrl(endpointFormModel?.[field.key])"
                />
                <EndpointValue v-else :value="displayUrl(endpointFormModel?.[field.key])" />
              </SpADescriptionsItem>
            </SpADescriptions>
          </SpACard>
        </template>
      </template>
    </SpATabs>
    <SpACard
      v-else
      variant="borderless"
      :styles="{ header: { height: '50px', border: 0 }, body: { padding: '10px 20px 20px' } }"
      title="基本信息"
    >
      <template #extra>
        <SpAButton type="primary" :loading="saving" @click="save">
          <template #icon><SpIcon name="icon-save" /></template>
          保存基本信息
        </SpAButton>
      </template>
      <SpAForm ref="formRef" :model="formModel" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" label-align="end">
        <SpARow :gutter="16">
          <SpACol :span="12">
            <SpAFormItem name="appType" label="应用类型">
              <SpAInput v-model:value="formModel.appTypeName" placeholder="请选择应用类型" disabled />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="status" label="应用状态">
              <SpASwitch v-model:checked="formModel.status" checked-children="启用" un-checked-children="禁用" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="appName" label="应用名称">
              <SpAInput v-model:value="formModel.appName" placeholder="请输入应用名称" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="icon" label="应用图标" required>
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
          <SpACol :span="12">
            <SpAFormItem name="appUrl" label="应用地址">
              <SpAInput v-model:value="formModel.appUrl" placeholder="请输入应用地址" />
            </SpAFormItem>
          </SpACol>
          <SpACol :span="12">
            <SpAFormItem name="describe" label="应用简介">
              <SpATextarea v-model:value="formModel.describe" :max-length="4000" allow-clear show-count placeholder="请输入应用简介" />
            </SpAFormItem>
          </SpACol>
        </SpARow>
      </SpAForm>
    </SpACard>
  </SpASpace>
</template>

<script lang="ts" setup>
  import { defineComponent, h, ref } from 'vue';
  import { message as Message } from 'antdv-next';
  import { SpFileUpload } from '@/components/registry/sp-components';
  import { PUBLIC_ASSET_UPLOAD_ACTION, publicAssetResponseContract } from '@/utils/file-upload';
  import { update, getByAppId, getEndpointByAppId } from '@/api/application';
  import type { ApplicationEndpointView } from '@/types/application';

  const props = defineProps({
    open: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    data: {
      type: String,
      required: false,
      default: () => {
        return '';
      },
    },
    showEndpoints: {
      type: Boolean,
      default: true,
    },
  });

  const emit = defineEmits<{ saved: [] }>();
  const saving = ref(false);
  const formRef = ref();
  const formModel = ref<any>({});
  const endpointFormModel = ref<ApplicationEndpointView | null>(null);
  const activeTab = ref('basic');
  const configTabs = computed(() =>
    props.showEndpoints
      ? [
          { key: 'basic', label: '基本信息' },
          { key: 'tenant', label: '租户认证页面' },
          { key: 'protocol', label: 'OAuth/OIDC 协议端点' },
        ]
      : [{ key: 'basic', label: '基本信息' }],
  );
  const tenantEndpointFields = [
    { key: 'loginUrl', label: '租户登录页' },
    { key: 'registerUrl', label: '独立注册页' },
    { key: 'forgotPasswordUrl', label: '忘记密码页' },
    { key: 'consentUrl', label: 'Consent 授权确认页' },
    { key: 'mfaUrl', label: 'MFA 验证页' },
    { key: 'mfaEnrollmentUrl', label: 'TOTP 绑定页' },
  ] as const;
  const protocolEndpointFields = [
    { key: 'issuer', label: 'Issuer', link: true },
    { key: 'authorizationUrl', label: 'Authorization', link: true },
    { key: 'tokenUrl', label: 'Token', link: true },
    { key: 'userinfoUrl', label: 'UserInfo', link: true },
    { key: 'discoveryUrl', label: 'Discovery', link: true },
    { key: 'jwksUrl', label: 'JWKS', link: true },
    { key: 'logoutUrl', label: 'Logout', link: true },
    { key: 'revokeTokenUrl', label: 'Revoke Token', link: true },
  ] as const;

  const EndpointValue = defineComponent({
    name: 'EndpointValue',
    props: {
      value: { type: String, default: '' },
      asLink: { type: Boolean, default: false },
      href: { type: String, default: '' },
    },
    emits: ['jump'],
    setup(valueProps, { emit: emitJump }) {
      return () => {
        const content = valueProps.asLink
          ? h(
              'a',
              {
                class: 'endpoint-value-link',
                title: valueProps.href,
                href: valueProps.href,
                target: '_blank',
                rel: 'noopener noreferrer',
                onClick: (event: MouseEvent) => {
                  event.preventDefault();
                  emitJump('jump', valueProps.href);
                },
              },
              valueProps.href,
            )
          : h('span', { class: 'endpoint-value', title: valueProps.value }, valueProps.value || '未初始化');
        return h('div', { class: 'endpoint-value-cell' }, content);
      };
    },
  });
  const loadData = async (appId: string) => {
    if (appId === '') return;
    formModel.value = await getByAppId({ appId });
    endpointFormModel.value = props.showEndpoints ? await getEndpointByAppId({ appId }) : null;
  };
  const displayUrl = (value?: string) => value || '未初始化';
  const isHttpUrl = (value?: string): value is string => {
    if (!value) return false;
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  };
  const jumpUrl = (href?: string) => {
    if (!isHttpUrl(href)) return;
    window.open(href, '_blank', 'noopener,noreferrer');
  };
  const validateAndSubmit = async () => {
    try {
      await formRef.value?.validate();
    } catch {
      return false;
    }
    return update({ ...formModel.value, appId: props.data });
  };
  const save = async () => {
    saving.value = true;
    try {
      if (await validateAndSubmit()) {
        Message.success('基本信息已保存');
        emit('saved');
      }
    } catch {
      Message.error('保存基本信息失败，请重试');
    } finally {
      saving.value = false;
    }
  };
  defineExpose({
    validateAndSubmit,
  });
  watchEffect(() => {
    // 在这里，你可以访问watchedValue的最新值
    if (props.open) {
      loadData(props.data);
    }
  });
</script>

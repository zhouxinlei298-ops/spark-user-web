<template>
  <section class="application-protocol-profile">
    <div class="section-heading">
      <div>
        <h3>协议档案与资源受众</h3>
        <SpATypographyText>
          展示应用协议档案与运行期允许的 resource/audience 绑定；可选资源来自全局 API 资源目录，与运行期准入同源。
        </SpATypographyText>
      </div>
      <SpAButton type="primary" @click="openCreate">
        <template #icon><SpIcon name="icon-plus" /></template>
        登记资源绑定
      </SpAButton>
    </div>

    <div class="profile-card">
      <template v-if="profile">
        <SpASpace size="middle" wrap>
          <SpATypographyText>协议档案：</SpATypographyText>
          <SpATag :color="profileTagColor(profile.protocolProfile)">{{ profileLabel(profile.protocolProfile) }}</SpATag>
          <SpATypographyText>受众策略：</SpATypographyText>
          <SpATag :color="audiencePolicyTagColor(profile.audiencePolicy)">
            {{ audiencePolicyLabel(profile.audiencePolicy) }}
          </SpATag>
          <SpATypographyText>配置版本：v{{ profile.profileVersion }}</SpATypographyText>
          <SpATypographyText>绑定数：{{ bindings.length }}</SpATypographyText>
          <SpASpace>
            <SpASwitch v-model:checked="scopeForm.introspectionCallerTrusted" @change="saveScope" />
            <span>{{ $t('application.introspection.callerTrusted') }}</span>
            <SpASwitch v-model:checked="scopeForm.introspectionExposable" @change="saveScope" />
            <span>{{ $t('application.introspection.exposable') }}</span>
          </SpASpace>
        </SpASpace>
        <SpATypographyText type="secondary">
          {{ profileDescription(profile.protocolProfile) }}
        </SpATypographyText>
      </template>
      <SpAEmpty v-else description="该应用未登记协议档案或档案已停用，令牌签发按部署默认策略 fail-closed 处理。" />
    </div>

    <SpAlert
      v-if="requiredResourceWithoutBinding"
      type="error"
      show-icon
      title="当前受众策略为 required-resource 且绑定数为 0：切换该策略后该应用所有令牌请求将被拒绝。"
      class="audience-policy-alert"
    />

    <SpATable :data-source="bindings" :loading="Boolean(loading)" :pagination="false" :columns="columns" row-key="resourceIndicator">
      <template #bodyCell="{ record, column }">
        <template v-if="column.key === 'audience'">
          {{ record.audience || record.resourceIndicator }}
        </template>
        <template v-if="column.key === 'actions'">
          <SpASpace>
            <SpAButton size="small" @click="openEdit(record)">编辑受众</SpAButton>
            <SpAPopconfirm
              title="删除后该资源立即退出运行期准入集合，是否继续？"
              :ok-button-props="DANGER_OK_BUTTON_PROPS"
              ok-text="移除"
              @confirm="remove(record)"
            >
              <SpAButton size="small" danger>移除</SpAButton>
            </SpAPopconfirm>
          </SpASpace>
        </template>
      </template>
      <template #emptyText>
        <SpAEmpty description="尚未登记任何资源绑定；不带 resource 的请求按协议档案的受众策略处理。" />
      </template>
    </SpATable>

    <SpADrawer :open="drawerVisible" :title="drawerTitle" :size="'640px'" destroy-on-hidden @close="closeDrawer">
      <div class="application-dialog-body">
        <SpAForm ref="formRef" :model="form" layout="vertical">
          <SpAFormItem name="resourceIndicator" label="资源" :rules="[{ required: true, message: '请选择资源' }]">
            <SpASelect
              v-model:value="form.resourceIndicator"
              :options="resourceOptions"
              :disabled="editing"
              show-search
              option-filter-prop="label"
              placeholder="选择全局 API 资源目录中的启用资源"
            />
          </SpAFormItem>
          <SpAFormItem name="audience" label="显式受众">
            <SpAInput v-model:value="form.audience" allow-clear placeholder="留空时受众等于资源 URI" />
            <template #extra>
              仅在目标系统校验 aud 认可的串与资源身份标识不同时填写（映射为令牌实际 aud）； 留空则 aud = 资源身份标识。
            </template>
          </SpAFormItem>
          <SpAFormItem name="enabled">
            <SpASwitch v-model:checked="form.enabled" />
            <span class="inline-label">绑定生效（停用后该资源退出准入集合）</span>
          </SpAFormItem>
        </SpAForm>
      </div>
      <template #footer>
        <SpASpace>
          <SpAButton @click="closeDrawer">取消</SpAButton>
          <SpAButton type="primary" :loading="saving" @click="submit">保存</SpAButton>
        </SpASpace>
      </template>
    </SpADrawer>
  </section>
</template>

<script setup lang="ts">
  import { computed, reactive, ref, watch } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { useI18n } from 'vue-i18n';
  import { message as Message, Modal } from 'antdv-next';
  import {
    getProtocolProfile,
    listEnabledResources,
    removeBinding,
    saveBinding,
    saveIntrospectionScope,
    type ApplicationProtocolProfileView,
    type ApiResourceView,
    type ResourceBindingView,
  } from '@/api/resource-catalog';

  const { t } = useI18n();
  const props = defineProps<{ open?: boolean; data: string }>();

  const columns = [
    { title: '资源 URI', dataIndex: 'resourceIndicator', key: 'resourceIndicator' },
    { title: '受众（aud）', key: 'audience' },
    { title: '绑定版本', dataIndex: 'version', key: 'version', width: 110 },
    { title: '操作', key: 'actions', width: 180 },
  ] as any[];

  const loading = ref(false);
  const saving = ref(false);
  const profile = ref<ApplicationProtocolProfileView | null>(null);
  const catalogResources = ref<ApiResourceView[]>([]);
  const drawerVisible = ref(false);
  const editing = ref(false);
  const editingVersion = ref<number>();
  const formRef = ref();
  const form = reactive<{ resourceIndicator?: string; audience?: string; enabled: boolean }>({ enabled: true });
  const scopeForm = reactive({ introspectionCallerTrusted: false, introspectionExposable: false });
  let scopeSaving = false;

  const bindings = computed<ResourceBindingView[]>(() => profile.value?.resources ?? []);
  const drawerTitle = computed(() => (editing.value ? '编辑资源绑定' : '登记资源绑定'));
  const boundIndicators = computed(() => new Set(bindings.value.map((item) => item.resourceIndicator)));
  // 排除已绑定资源；编辑时保留当前编辑项保证回显正确
  const resourceOptions = computed(() =>
    catalogResources.value
      .filter((item) => item.enabled !== false)
      .filter((item) => !boundIndicators.value.has(item.resourceIndicator) || item.resourceIndicator === form.resourceIndicator)
      .map((item) => ({
        label: `${item.displayName || item.resourceIndicator}（${item.resourceIndicator}）`,
        value: item.resourceIndicator,
      })),
  );

  const profileLabel = (value: string) =>
    ({ 'apollo-projected': 'Apollo 投影接入', 'standard-jwt-oidc': '标准 JWT/OIDC', 'introspection-only': '仅内省' })[value] || value;
  const profileTagColor = (value: string) =>
    ({ 'apollo-projected': 'purple', 'standard-jwt-oidc': 'blue', 'introspection-only': 'orange' })[value] || 'default';
  const profileDescription = (value: string) =>
    ({
      'apollo-projected': '第三方 userinfo 走 Apollo 投影 + 受信 introspection，Discovery/JWKS 归 SparkIAM issuer 所有。',
      'standard-jwt-oidc': '标准 JWT 受众策略：resource 参数即受众，非法 resource 按 invalid_target 拒绝。',
      'introspection-only': '仅提供受信 introspection，不签发面向第三方的 JWT 受众。',
    })[value] || '协议档案值不在已知集合，运行期按部署默认策略处理。';

  // 受众策略是部署级配置（后端取自 spark.iam.protocol-plane.*），不在本页修改，仅展示与预警
  const audiencePolicyLabel = (value: string) =>
    ({
      'pass-through': '透传（pass-through）',
      'default-client': '缺省回退 client（default-client）',
      'required-resource': '强制 resource（required-resource）',
    })[value] || value;
  const audiencePolicyTagColor = (value: string) =>
    ({ 'pass-through': 'green', 'default-client': 'blue', 'required-resource': 'red' })[value] || 'default';
  const requiredResourceWithoutBinding = computed(
    () => profile.value?.audiencePolicy === 'required-resource' && bindings.value.length === 0,
  );

  const load = async () => {
    if (!props.open || !props.data) return;
    loading.value = true;
    try {
      const [profileResult, resources] = await Promise.all([getProtocolProfile(props.data), listEnabledResources()]);
      profile.value = profileResult;
      if (profileResult) {
        scopeForm.introspectionCallerTrusted = profileResult.introspectionCallerTrusted;
        scopeForm.introspectionExposable = profileResult.introspectionExposable;
      }
      catalogResources.value = resources || [];
    } finally {
      loading.value = false;
    }
  };

  const saveScope = async () => {
    if (!profile.value || scopeSaving) return;
    await new Promise<void>((resolve) => {
      Modal.confirm({
        title: t('application.introspection.confirm'),
        content: t('application.introspection.confirmContent'),
        onOk: async () => {
          scopeSaving = true;
          try {
            // Switch 的 change 事件早于 v-model 落值，提交时以确认时刻的表单状态为准。
            await saveIntrospectionScope({
              appId: props.data,
              ...scopeForm,
              expectedVersion: profile.value!.profileVersion,
            });
            Message.success(t('application.introspection.saved'));
            await load();
          } catch {
            Object.assign(scopeForm, {
              introspectionCallerTrusted: profile.value!.introspectionCallerTrusted,
              introspectionExposable: profile.value!.introspectionExposable,
            });
          } finally {
            scopeSaving = false;
            resolve();
          }
        },
        onCancel: () => {
          Object.assign(scopeForm, {
            introspectionCallerTrusted: profile.value!.introspectionCallerTrusted,
            introspectionExposable: profile.value!.introspectionExposable,
          });
          resolve();
        },
      });
    });
  };

  const openCreate = () => {
    editing.value = false;
    editingVersion.value = undefined;
    form.resourceIndicator = undefined;
    form.audience = undefined;
    form.enabled = true;
    drawerVisible.value = true;
  };

  const openEdit = (record: ResourceBindingView) => {
    editing.value = true;
    editingVersion.value = record.version;
    form.resourceIndicator = record.resourceIndicator;
    form.audience = record.audience === record.resourceIndicator ? undefined : record.audience;
    form.enabled = true;
    drawerVisible.value = true;
  };

  const closeDrawer = () => {
    drawerVisible.value = false;
    formRef.value?.clearValidate?.();
  };

  const submit = async () => {
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    saving.value = true;
    try {
      await saveBinding({
        appId: props.data,
        resourceIndicator: form.resourceIndicator as string,
        audience: form.audience?.trim() || undefined,
        enabled: form.enabled,
        expectedVersion: editing.value ? editingVersion.value : undefined,
      });
      Message.success('资源绑定已保存');
      drawerVisible.value = false;
      await load();
    } finally {
      saving.value = false;
    }
  };

  const remove = async (record: ResourceBindingView) => {
    await removeBinding({ appId: props.data, resourceIndicator: record.resourceIndicator });
    Message.success('资源绑定已删除');
    await load();
  };

  watch(
    () => [props.open, props.data],
    () => {
      if (props.open) load();
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .application-protocol-profile {
    margin-top: 28px;
    padding-top: 20px;
    border-top: 1px solid var(--sp-color-border-default);
  }
  .section-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 16px;
  }
  .section-heading h3 {
    margin: 0 0 4px;
    font-size: 16px;
    font-weight: 500;
  }
  .profile-card {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 16px;
    margin-bottom: 16px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 8px;
    background: var(--sp-color-surface-page);
  }
  .audience-policy-alert {
    margin-bottom: 16px;
  }
  .inline-label {
    margin-left: 8px;
  }

  .application-dialog-body {
    padding: 16px;
    background: var(--sp-color-fill-subtle);
    border-radius: var(--sp-border-radius-block);
  }
</style>

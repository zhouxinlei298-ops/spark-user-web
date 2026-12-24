<template>
  <div class="token-policy">
    <div class="section-heading">
      <div>
        <h3>令牌策略</h3>
        <SpATypographyText>覆盖该应用签发令牌的有效期配置。</SpATypographyText>
      </div>
      <SpASpace>
        <SpAPopconfirm
          v-if="policyId"
          title="删除后将回退到部署默认值，是否继续？"
          :ok-button-props="DANGER_OK_BUTTON_PROPS"
          ok-text="删除覆盖"
          @confirm="remove"
        >
          <SpAButton danger>删除覆盖</SpAButton>
        </SpAPopconfirm>
        <SpAButton @click="load">重置</SpAButton>
        <SpAButton type="primary" :loading="saving" @click="save">保存令牌策略</SpAButton>
      </SpASpace>
    </div>
    <SpAlert
      type="info"
      :show-icon="true"
      style="margin-bottom: 16px"
      title="默认展示部署默认值；清空字段后保存将继承部署默认值。配置后覆盖部署默认值，对应用签发的令牌立即生效。"
    />
    <SpASpin :spinning="Boolean(loading)">
      <SpAForm ref="formRef" :model="form" layout="vertical" class="policy-form">
        <div class="form-grid">
          <SpAFormItem name="accessTokenTtlOverride" label="Access Token TTL（秒）">
            <SpAInputNumber
              v-model:value="form.accessTokenTtlOverride"
              :min="1"
              :max="86400"
              suffix="秒"
              :placeholder="`默认 ${DEFAULT_TOKEN_POLICY.accessTokenTtlOverride}`"
              allow-clear
            />
          </SpAFormItem>
          <SpAFormItem name="refreshTokenTtlOverride" label="Refresh Token TTL（秒）">
            <SpAInputNumber
              v-model:value="form.refreshTokenTtlOverride"
              :min="1"
              :max="2592000"
              suffix="秒"
              :placeholder="`默认 ${DEFAULT_TOKEN_POLICY.refreshTokenTtlOverride}`"
              allow-clear
            />
          </SpAFormItem>
          <SpAFormItem name="authorizationCodeTtlOverride" label="Authorization Code TTL（秒）">
            <SpAInputNumber
              v-model:value="form.authorizationCodeTtlOverride"
              :min="1"
              :max="600"
              suffix="秒"
              :placeholder="`默认 ${DEFAULT_TOKEN_POLICY.authorizationCodeTtlOverride}`"
              allow-clear
            />
          </SpAFormItem>
          <SpAFormItem name="idTokenTtlOverride" label="ID Token TTL（秒）">
            <SpAInputNumber
              v-model:value="form.idTokenTtlOverride"
              :min="1"
              :max="86400"
              suffix="秒"
              :placeholder="`默认 ${DEFAULT_TOKEN_POLICY.idTokenTtlOverride}`"
              allow-clear
            />
          </SpAFormItem>
        </div>
      </SpAForm>
    </SpASpin>
    <SpADivider />
    <div class="auth-records-section">
      <div class="section-header">
        <SpATypographyTitle :level="5">授权记录</SpATypographyTitle>
        <SpASpace>
          <SpAButton size="small" :loading="recordsLoading" @click="loadRecords">刷新</SpAButton>
          <SpAPopconfirm
            v-if="records.length"
            title="撤销后该应用所有令牌立即失效，是否继续？"
            :ok-button-props="DANGER_OK_BUTTON_PROPS"
            ok-text="撤销全部"
            @confirm="revokeRecords"
          >
            <SpAButton size="small" danger :loading="revoking">撤销全部</SpAButton>
          </SpAPopconfirm>
        </SpASpace>
      </div>
      <SpATable
        v-if="records.length"
        :data-source="records"
        :pagination="{ pageSize: 10 }"
        size="small"
        :scroll="{ x: 800 }"
        :columns="migratedTableColumns6"
      >
        <template #bodyCell="{ record, column }">
          <template v-if="column.key === 'column_2_1'">
            {{ (record.authorizedScopes || []).join(', ') || '-' }}
          </template>
          <template v-if="column.key === 'column_3_2'">
            {{ record.issuedAt ? new Date(record.issuedAt).toLocaleString('zh-CN') : '-' }}
          </template>
          <template v-if="column.key === 'column_4_3'">
            {{ record.accessTokenExpiresAt ? new Date(record.accessTokenExpiresAt).toLocaleString('zh-CN') : '-' }}
          </template>
          <template v-if="column.key === 'column_5_4'">
            <SpATag v-if="record.accessTokenInvalidated" color="red">已撤销</SpATag>
            <SpATag v-else color="success">有效</SpATag>
          </template>
        </template>
      </SpATable>
      <SpAEmpty v-else description="暂无授权记录" />
    </div>
  </div>
</template>

<script setup lang="ts">
  import { reactive, ref, watch } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { message as Message } from 'antdv-next';
  import {
    deleteTokenPolicy,
    listAuthorizationRecords,
    revokeAuthorizationRecords,
    type ApplicationTokenPolicyRequest,
    type AuthorizationRecordView,
    listTokenPolicies,
    saveTokenPolicy,
    updateTokenPolicy,
  } from '@/api/application';

  const migratedTableColumns6 = [
    {
      title: '用户',
      dataIndex: 'principalName',
      width: 160,
      key: 'column_0_1',
    },
    {
      title: '授权类型',
      dataIndex: 'grantType',
      width: 140,
      key: 'column_1_1',
    },
    {
      title: 'Scope',
      width: 200,
      key: 'column_2_1',
    },
    {
      title: '签发时间',
      dataIndex: 'issuedAt',
      width: 170,
      key: 'column_3_2',
    },
    {
      title: '过期时间',
      dataIndex: 'accessTokenExpiresAt',
      width: 170,
      key: 'column_4_3',
    },
    {
      title: '状态',
      width: 100,
      key: 'column_5_4',
      align: 'center',
    },
  ] as any[];

  const props = defineProps<{ open?: boolean; data?: string }>();
  const formRef = ref();
  const loading = ref(false);
  const saving = ref(false);
  const policyId = ref<number>();
  const records = ref<AuthorizationRecordView[]>([]);
  const recordsLoading = ref(false);
  const revoking = ref(false);

  const DEFAULT_TOKEN_POLICY = {
    accessTokenTtlOverride: 3600,
    refreshTokenTtlOverride: 2592000,
    authorizationCodeTtlOverride: 300,
    idTokenTtlOverride: 3600,
  };

  const form = reactive<ApplicationTokenPolicyRequest>({ appId: '' });

  const load = async () => {
    if (!props.data) return;
    loading.value = true;
    try {
      form.appId = props.data;
      form.accessTokenTtlOverride = DEFAULT_TOKEN_POLICY.accessTokenTtlOverride;
      form.refreshTokenTtlOverride = DEFAULT_TOKEN_POLICY.refreshTokenTtlOverride;
      form.authorizationCodeTtlOverride = DEFAULT_TOKEN_POLICY.authorizationCodeTtlOverride;
      form.idTokenTtlOverride = DEFAULT_TOKEN_POLICY.idTokenTtlOverride;
      policyId.value = undefined;
      const policies = await listTokenPolicies({ appId: props.data });
      const policy = policies?.[0];
      if (!policy) return;
      policyId.value = policy.id;
      form.accessTokenTtlOverride = policy.accessTokenTtlOverride ?? DEFAULT_TOKEN_POLICY.accessTokenTtlOverride;
      form.refreshTokenTtlOverride = policy.refreshTokenTtlOverride ?? DEFAULT_TOKEN_POLICY.refreshTokenTtlOverride;
      form.authorizationCodeTtlOverride = policy.authorizationCodeTtlOverride ?? DEFAULT_TOKEN_POLICY.authorizationCodeTtlOverride;
      form.idTokenTtlOverride = policy.idTokenTtlOverride ?? DEFAULT_TOKEN_POLICY.idTokenTtlOverride;
    } finally {
      loading.value = false;
    }
  };

  const save = async () => {
    saving.value = true;
    try {
      const request = { ...form, id: policyId.value };
      const action = policyId.value ? updateTokenPolicy : saveTokenPolicy;
      await action(request);
      Message.success('令牌策略已保存');
      await load();
    } finally {
      saving.value = false;
    }
  };

  const remove = async () => {
    if (!policyId.value) return;
    await deleteTokenPolicy(policyId.value);
    Message.success('令牌策略已删除，回退到部署默认值');
    await load();
  };

  const loadRecords = async () => {
    if (!props.data) return;
    recordsLoading.value = true;
    try {
      records.value = await listAuthorizationRecords(props.data);
    } catch {
      records.value = [];
    } finally {
      recordsLoading.value = false;
    }
  };

  const revokeRecords = async () => {
    if (!props.data) return;
    revoking.value = true;
    try {
      const count = await revokeAuthorizationRecords(props.data);
      Message.success(`已撤销 ${count} 条授权记录`);
      await loadRecords();
    } finally {
      revoking.value = false;
    }
  };

  watch(
    () => props.open,
    (open) => {
      if (open) {
        load();
        loadRecords();
      }
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .policy-form {
    width: 100%;
  }
  .form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .section-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 16px;

    h3 {
      margin: 0 0 4px;
      font-size: 16px;
      font-weight: 500;
      line-height: 24px;
    }
  }
  .auth-records-section {
    margin-top: 8px;
  }
  .section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }
  @media (max-width: 768px) {
    .section-heading {
      flex-direction: column;
    }

    .form-grid {
      grid-template-columns: 1fr;
      gap: 0;
    }
  }
</style>

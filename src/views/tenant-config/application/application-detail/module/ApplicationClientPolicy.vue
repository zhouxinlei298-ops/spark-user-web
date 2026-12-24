<template>
  <section class="application-client-policy">
    <div class="section-heading">
      <div>
        <h3>OIDC 客户端元数据</h3>
        <SpATypographyText>配置 ID Token 签名、令牌端点认证方式、主体标识等 OIDC 协议参数。留空字段继承部署默认值。</SpATypographyText>
      </div>
      <SpASpace>
        <SpAPopconfirm
          v-if="policyId"
          title="删除后将回退到部署默认值，是否继续？"
          :ok-button-props="DANGER_OK_BUTTON_PROPS"
          ok-text="删除覆盖"
          @confirm="remove"
        >
          <SpAButton danger>
            <template #icon><SpIcon name="icon-delete" /></template>
            删除覆盖
          </SpAButton>
        </SpAPopconfirm>
        <SpAButton type="primary" :loading="saving" @click="save">
          <template #icon><SpIcon name="icon-save" /></template>
          保存客户端元数据
        </SpAButton>
      </SpASpace>
    </div>
    <SpAForm ref="formRef" :model="form" layout="vertical" class="policy-form">
      <div class="policy-grid">
        <SpAFormItem name="idTokenSignedResponseAlg" label="ID Token 签名算法">
          <SpASelect v-model:value="form.idTokenSignedResponseAlg" :options="idTokenAlgOptions" allow-clear placeholder="留空继承默认值" />
        </SpAFormItem>
        <SpAFormItem name="tokenEndpointAuthSigningAlg" label="令牌端点签名算法">
          <SpASelect
            v-model:value="form.tokenEndpointAuthSigningAlg"
            :options="signingAlgOptions"
            allow-clear
            placeholder="留空继承默认值"
          />
        </SpAFormItem>
        <SpAFormItem name="tokenEndpointAuthMethod" label="令牌端点认证方式">
          <SpASelect v-model:value="form.tokenEndpointAuthMethod" :options="authMethodOptions" allow-clear placeholder="留空继承默认值" />
        </SpAFormItem>
        <SpAFormItem name="subjectType" label="主体类型">
          <SpASelect v-model:value="form.subjectType" :options="subjectTypeOptions" allow-clear placeholder="留空继承默认值" />
        </SpAFormItem>
      </div>
      <div v-if="form.subjectType === 'pairwise'" class="policy-grid">
        <SpAFormItem name="sectorIdentifierUri" label="Sector Identifier URI" :rules="sectorUriRules">
          <SpAInput v-model:value="form.sectorIdentifierUri" placeholder="https://example.com/sector/abcdef" allow-clear />
        </SpAFormItem>
      </div>
      <div class="policy-grid">
        <SpAFormItem name="jwksUri" label="JWKS URI">
          <SpAInput v-model:value="form.jwksUri" placeholder="https://example.com/.well-known/jwks.json" allow-clear />
        </SpAFormItem>
        <SpAFormItem name="defaultMaxAgeSeconds" label="默认最大认证时长">
          <SpASpaceCompact class="policy-compact">
            <SpAInputNumber
              v-model:value="form.defaultMaxAgeSeconds"
              class="policy-compact__number"
              :min="0"
              placeholder="留空继承默认值"
            />
            <SpASpaceAddon>秒</SpASpaceAddon>
          </SpASpaceCompact>
        </SpAFormItem>
      </div>
      <SpAFormItem name="jwks" label="客户端公钥 JWK 集">
        <SpATextarea v-model:value="form.jwks" placeholder='{"keys":[{"kty":"RSA",...}]}' :auto-size="{ minRows: 3, maxRows: 8 }" />
      </SpAFormItem>
      <SpAFormItem name="defaultAcrValues" label="默认 ACR 值">
        <SpAInput v-model:value="form.defaultAcrValues" placeholder="urn:spark-iam:acr:mfa（多个值用空格或逗号分隔）" allow-clear />
        <template #extra>仅使用已登记等级；历史 URN 别名不参与强度判定。</template>
      </SpAFormItem>
      <SpAFormItem name="minimumAcrValue" label="客户端最低 ACR">
        <SpASelect
          v-model:value="form.minimumAcrValue"
          :options="minimumAcrOptions"
          allow-clear
          show-search
          placeholder="留空表示不设下限"
        />
        <template #extra
          >低于该等级的授权请求一律强制升级（例如设为 MFA 后请求 acr:pwd 也会被拒绝）；留空保持存量行为。 自定义 URN 必须先在下方的 ACR →
          LoA 映射中登记。</template
        >
      </SpAFormItem>
      <SpAFormItem name="acrLoaMap" label="ACR → LoA 映射" :rules="acrLoaMapRules">
        <SpATextarea v-model:value="form.acrLoaMap" placeholder='{"urn:example:acr:hardware":40}' :auto-size="{ minRows: 2, maxRows: 6 }" />
        <template #extra
          >JSON 对象，键为自定义 ACR URN（最多 64 项），值为 0-100 的 LoA 秩；未登记的 URN 在协议侧按"无法证明"处理。</template
        >
      </SpAFormItem>
      <SpAFormItem name="requireAuthTime">
        <SpASwitch v-model:checked="form.requireAuthTime" />
        <span class="inline-label">在 ID Token 中强制携带 auth_time</span>
      </SpAFormItem>
    </SpAForm>
  </section>
</template>

<script setup lang="ts">
  import { reactive, ref, watchEffect } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { message as Message } from 'antdv-next';

  import {
    deleteClientPolicy,
    listClientPolicies,
    saveClientPolicy,
    updateClientPolicy,
    type ApplicationClientPolicyRequest,
  } from '@/api/application';

  const props = defineProps<{ open?: boolean; data: string }>();

  const asymmetricAlgOptions = ['RS256', 'RS384', 'RS512', 'ES256', 'ES384', 'ES512', 'PS256', 'PS384', 'PS512', 'EdDSA'];
  const idTokenAlgOptions = [...asymmetricAlgOptions, 'none'].map((value) => ({ label: value, value }));
  const signingAlgOptions = [...asymmetricAlgOptions, 'HS256', 'HS512'].map((value) => ({ label: value, value }));
  const authMethodOptions = [
    { label: 'client_secret_basic', value: 'client_secret_basic' },
    { label: 'client_secret_post', value: 'client_secret_post' },
    { label: 'client_secret_jwt', value: 'client_secret_jwt' },
    { label: 'private_key_jwt', value: 'private_key_jwt' },
    { label: 'none', value: 'none' },
  ];
  const subjectTypeOptions = [
    { label: 'public（公开标识）', value: 'public' },
    { label: 'pairwise（成对伪名标识）', value: 'pairwise' },
  ];
  // 规范化等级：不兼容旧 ACR/LoA，因此不提供 urn:mace:* 之类历史别名。
  const acrLevelOptions = [
    { label: 'pwd（单因素）', value: 'urn:spark-iam:acr:pwd' },
    { label: 'mfa（多因素，≥2 类因子）', value: 'urn:spark-iam:acr:mfa' },
    { label: 'mfa-strong（含抗钓鱼强因子）', value: 'urn:spark-iam:acr:mfa-strong' },
  ];
  const minimumAcrOptions = acrLevelOptions;
  const sectorUriRules = [{ required: true, message: 'pairwise 主体类型必须配置 Sector Identifier URI' }];
  // 与后端 ApplicationClientPolicyValidator 保持同一口径：JSON 对象、键为 URN 形状、值为 0-100 整数。
  const acrLoaMapRules = [
    {
      validator: async (_rule, value: string | undefined) => {
        if (!value) return;
        let parsed: unknown;
        try {
          parsed = JSON.parse(value);
        } catch {
          throw new Error('必须是合法 JSON 对象');
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('必须是 JSON 对象');
        const entries = Object.entries(parsed as Record<string, unknown>);
        if (entries.length === 0) throw new Error('至少登记一项 ACR 映射');
        if (entries.length > 64) throw new Error('ACR 映射最多 64 项');
        // 按登记顺序返回首个不合格条目，保持与逐条校验一致的报错优先级。
        const failure = entries.reduce<string | undefined>((message, [urn, rank]) => {
          if (message) return message;
          if (!/^[A-Za-z0-9:._-]{1,128}$/.test(urn)) return `ACR 键格式不合法：${urn}`;
          if (typeof rank !== 'number' || !Number.isInteger(rank) || rank < 0 || rank > 100) {
            return `LoA 秩必须是 0-100 的整数：${urn}`;
          }
          return undefined;
        }, undefined);
        if (failure) throw new Error(failure);
      },
    },
  ];

  const formRef = ref();
  const saving = ref(false);
  const policyId = ref<number>();
  const form = reactive<ApplicationClientPolicyRequest>({ appId: '' });

  const resetForm = () => {
    form.idTokenSignedResponseAlg = undefined;
    form.tokenEndpointAuthSigningAlg = undefined;
    form.tokenEndpointAuthMethod = undefined;
    form.subjectType = undefined;
    form.sectorIdentifierUri = undefined;
    form.jwksUri = undefined;
    form.jwks = undefined;
    form.requireAuthTime = undefined;
    form.defaultMaxAgeSeconds = undefined;
    form.defaultAcrValues = undefined;
    form.minimumAcrValue = undefined;
    form.acrLoaMap = undefined;
    policyId.value = undefined;
  };

  const load = async () => {
    if (!props.open || !props.data) return;
    resetForm();
    form.appId = props.data;
    const policies = await listClientPolicies({ appId: props.data });
    const policy = policies?.[0];
    if (!policy) return;
    policyId.value = policy.id;
    form.idTokenSignedResponseAlg = policy.idTokenSignedResponseAlg;
    form.tokenEndpointAuthSigningAlg = policy.tokenEndpointAuthSigningAlg;
    form.tokenEndpointAuthMethod = policy.tokenEndpointAuthMethod;
    form.subjectType = policy.subjectType;
    form.sectorIdentifierUri = policy.sectorIdentifierUri;
    form.jwksUri = policy.jwksUri;
    form.jwks = policy.jwks;
    form.requireAuthTime = policy.requireAuthTime;
    form.defaultMaxAgeSeconds = policy.defaultMaxAgeSeconds;
    form.defaultAcrValues = policy.defaultAcrValues;
    form.minimumAcrValue = policy.minimumAcrValue;
    form.acrLoaMap = policy.acrLoaMap;
  };

  const save = async () => {
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    // 至少配置一项实质策略，避免提交全空记录
    const hasAny =
      form.idTokenSignedResponseAlg ||
      form.tokenEndpointAuthSigningAlg ||
      form.tokenEndpointAuthMethod ||
      form.subjectType ||
      form.sectorIdentifierUri ||
      form.jwksUri ||
      form.jwks ||
      form.requireAuthTime ||
      form.defaultMaxAgeSeconds != null ||
      form.defaultAcrValues ||
      form.minimumAcrValue ||
      form.acrLoaMap;
    if (!hasAny) {
      Message.warning('至少配置一项客户端策略，不允许保存空策略');
      return;
    }
    saving.value = true;
    try {
      const request: ApplicationClientPolicyRequest = { ...form, appId: props.data, id: policyId.value };
      const action = policyId.value ? updateClientPolicy : saveClientPolicy;
      await action(request);
      Message.success('OIDC 客户端元数据已保存');
      await load();
    } finally {
      saving.value = false;
    }
  };

  const remove = async () => {
    if (!policyId.value) return;
    await deleteClientPolicy(policyId.value);
    Message.success('OIDC 客户端元数据已删除，回退到部署默认值');
    await load();
  };

  watchEffect(() => {
    if (props.open) load();
  });
</script>

<style scoped lang="less">
  .application-client-policy {
    margin-top: 28px;
    padding-top: 20px;
    border-top: 1px solid var(--sp-color-border-default);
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
  .policy-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .policy-compact {
    width: 100%;
  }
  .policy-compact__number {
    flex: 1;
    width: auto;
    min-width: 0;
  }
  .inline-label {
    margin-left: 12px;
    color: var(--sp-color-text-secondary);
  }
  @media (max-width: 768px) {
    .section-heading {
      flex-direction: column;
    }
    .policy-grid {
      grid-template-columns: 1fr;
    }
  }
</style>

<template>
  <section class="oidc-client-config">
    <SpAlert type="info" class="oidc-intro" title="Spark统一认证管理平台默认使用 OIDC（OpenID Connect）协议。">
      <template #icon>
        <SpIcon name="icon-exclamation-circle-fill" />
      </template>
    </SpAlert>
    <SpAForm :model="formModel" layout="vertical" class="oidc-client-form">
      <section class="config-section">
        <div class="section-header">
          <div>
            <h4>授权模式</h4>
            <p>选择客户端支持的 OAuth 2.0 授权方式。</p>
          </div>
          <SpATooltip title="回调地址格式与准入规则由服务端统一校验。" placement="topRight">
            <SpIcon name="icon-question-circle" />
          </SpATooltip>
        </div>
        <SpACheckboxGroup v-model:value="formModel.grantTypeList" class="chip-group">
          <SpACheckbox
            v-for="grantType in grantTypeOptions"
            :key="grantType.type"
            :value="grantType.type"
            class="chip"
            :styles="chipStyles"
          >
            <SpATooltip :title="grantType.type" placement="top">
              <span class="chip-label">
                {{ grantType.label }}
                <SpATag v-if="!grantType.standard" color="volcano" class="chip-tag">扩展</SpATag>
              </span>
            </SpATooltip>
          </SpACheckbox>
        </SpACheckboxGroup>
      </section>

      <section class="config-section">
        <div class="section-header">
          <div>
            <h4>回调地址</h4>
            <p>多个地址用空格或逗号分隔；服务端统一校验回调地址。</p>
          </div>
        </div>
        <SpARow :gutter="16" class="callback-grid">
          <SpACol :xs="24" :xl="12">
            <SpAFormItem name="redirectUri" label="登录回调地址">
              <SpATextarea
                v-model:value="formModel.redirectUri"
                placeholder="https://client.example.com/callback"
                :auto-size="{ minRows: 2, maxRows: 6 }"
              />
              <template #extra>授权码模式下必填。</template>
            </SpAFormItem>
          </SpACol>
          <SpACol :xs="24" :xl="12">
            <SpAFormItem name="logoutRedirectUri" label="注销回调地址">
              <SpATextarea
                v-model:value="formModel.logoutRedirectUri"
                placeholder="https://client.example.com/logout-callback"
                :auto-size="{ minRows: 2, maxRows: 6 }"
              />
              <template #extra>留空表示不配置注销回跳。</template>
            </SpAFormItem>
          </SpACol>
        </SpARow>
      </section>

      <section class="config-section">
        <div class="section-header">
          <div>
            <h4>协议约束</h4>
            <p>{{ requiresRedirectUri ? '授权码流程仅支持 code 响应类型。' : '当前授权方式不使用授权端点，无需响应类型。' }}</p>
          </div>
        </div>
        <div class="protocol-fact">
          <SpATag color="blue">{{ requiresRedirectUri ? 'code' : '不适用' }}</SpATag>
          <div>
            <span class="fact-title">{{ requiresRedirectUri ? '授权码响应' : '非授权码流程' }}</span>
            <p>{{ requiresRedirectUri ? '通过一次性授权码换取令牌。' : '客户端按已登记的 grant 获取令牌，不配置 code 响应类型。' }}</p>
          </div>
        </div>
      </section>

      <section class="config-section">
        <div class="section-header">
          <div>
            <h4>OIDC Scope</h4>
            <p>决定客户端可申请的用户身份信息与资源范围。</p>
          </div>
        </div>
        <SpACheckboxGroup v-model:value="formModel.scopeCodeList" class="chip-group">
          <SpACheckbox
            v-for="oauthScope in oauthScopesData"
            :key="oauthScope.dataCode"
            :value="oauthScope.dataValue"
            class="chip"
            :styles="chipStyles"
          >
            <SpATooltip :title="oauthScope.dataCode" placement="top">
              <span class="chip-label">{{ oauthScope.dataName }}</span>
            </SpATooltip>
          </SpACheckbox>
        </SpACheckboxGroup>
      </section>

      <section class="config-section">
        <div class="section-header">
          <div>
            <h4>安全增强</h4>
            <p>按客户端形态开启协议保护与访问控制。</p>
          </div>
        </div>
        <SpOptionCardGroup
          :model-value="securitySelection"
          mode="checkbox"
          aria-label="安全增强"
          :min-width="280"
          :options="securityOptions"
          @update:model-value="updateSecuritySelection"
        >
          <template #title="{ option }">
            <span class="security-option-title">
              {{ option.label }}
              <SpATooltip :title="securityTooltip(option.value)" placement="topRight">
                <SpIcon name="icon-question-circle" />
              </SpATooltip>
            </span>
          </template>
        </SpOptionCardGroup>
      </section>
    </SpAForm>
  </section>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import type { CSSProperties } from 'vue';
  import { SpOptionCardGroup, type SpOptionCardOption, type SpOptionCardValue } from '@sparkzxl/ui-components';
  import { listGrantTypes, oauthScopeList, type GrantTypeOption } from '@/api/application';

  const props = defineProps({
    open: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    protocol: {
      type: String,
      required: false,
      default: () => {
        return '';
      },
    },
    data: {
      type: Object,
      required: false,
      default: () => {
        return {};
      },
    },
  });

  // RFC 标准授权的展示名；扩展授权用服务端 descriptor 声明的 displayName
  const STANDARD_LABELS: Record<string, string> = {
    authorization_code: '授权码',
    client_credentials: '客户端凭证',
    refresh_token: '刷新令牌',
  };
  const grantLabel = (g: GrantTypeOption) => (g.standard ? STANDARD_LABELS[g.type] || g.type : g.displayName || g.type);

  const currentProtocol = ref('');
  const formModel = ref<any>({});
  const grantTypeOptions = ref<(GrantTypeOption & { label: string })[]>([]);
  const oauthScopesData = ref<any[]>([]);
  const requiresRedirectUri = computed(() => (formModel.value.grantTypeList || []).includes('authorization_code'));

  // 官方 styles 语义槽位：药丸 chip 的图标与文字间距，避免 :deep 穿透 Checkbox 内部结构。
  const chipStyles: Record<string, CSSProperties> = {
    icon: { width: '14px', height: '14px' },
    label: { paddingLeft: '6px', fontSize: '13px', lineHeight: '28px' },
  };

  const SECURITY_FIELDS = ['enablePkce', 'isRestrictLogin', 'autoApprove'] as const;
  type SecurityField = (typeof SECURITY_FIELDS)[number];

  const securityOptions: SpOptionCardOption[] = [
    { value: 'enablePkce', label: '启用 PKCE', description: '适用于 SPA、移动端等公共客户端' },
    { value: 'isRestrictLogin', label: '限制登录', description: '仅允许指定用户完成登录' },
    { value: 'autoApprove', label: '客户端级自动授权', description: '跳过授权确认页；仅限可信服务端客户端' },
  ];

  const securityTooltips: Record<SecurityField, string> = {
    enablePkce: '当前授权码流程固定校验 PKCE，且仅接受 S256。该开关用于将客户端元数据标记为强制 PKCE；SPA、移动端等公共客户端始终强制。',
    isRestrictLogin: '如果勾选，则影响到所有账户的登录，这时候需要配置允许登录的用户，允许特定的用户进行登录',
    autoApprove:
      '开启后 sys_application_client.auto_approve=true，运行时优先于 prompt=consent 和 Scope 自动授权策略，跳过整个授权确认页。关闭后是否显示确认页仍由每个 Scope 的自动授权/隐藏策略决定，不会强制确认。公共客户端开启将被服务端拒绝。',
  };

  const securitySelection = computed<SecurityField[]>(() => SECURITY_FIELDS.filter((field) => Boolean(formModel.value[field])));

  const updateSecuritySelection = (value: SpOptionCardValue | SpOptionCardValue[]) => {
    const selected = new Set((Array.isArray(value) ? value : [value]).map(String));
    SECURITY_FIELDS.forEach((field) => {
      formModel.value[field] = selected.has(field);
    });
  };

  const securityTooltip = (value: SpOptionCardValue) => securityTooltips[String(value) as SecurityField] ?? '';
  const fetchOidcDictData = async () => {
    // 授权模式以服务端为唯一数据源；implicit 已不再支持，兼容未重启的后端选项。
    const grantTypes = await listGrantTypes();
    grantTypeOptions.value = (grantTypes || [])
      .filter((grantType) => grantType.type !== 'implicit')
      .map((g) => ({
        ...g,
        label: grantLabel(g),
      }))
      .sort((a, b) => Number(b.standard) - Number(a.standard));
    const scopeList = await oauthScopeList({ status: true });
    oauthScopesData.value = scopeList.map((scope: any) => ({
      dataCode: scope.scopeCode,
      dataValue: scope.scopeCode,
      dataName: scope.scopeName,
    }));
  };
  const loadFormModel = (data: any) => {
    fetchOidcDictData();
    formModel.value = data;
  };
  watchEffect(() => {
    // 在这里，你可以访问watchedValue的最新值
    if (props.open) {
      loadFormModel(props.data);
      currentProtocol.value = props.protocol;
    }
  });
</script>

<style scoped lang="less">
  .oidc-client-config {
    width: 100%;
  }

  .oidc-intro {
    margin-bottom: 8px;
  }

  .oidc-client-form {
    width: 100%;
  }

  .config-section {
    margin-top: 20px;
    padding-top: 20px;
    border-top: 1px solid var(--sp-color-border-default);

    &:first-child {
      margin-top: 12px;
      padding-top: 0;
      border-top: none;
    }
  }

  .section-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 14px;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
    line-height: 20px;

    h4 {
      margin: 0 0 2px;
      color: var(--sp-color-text-primary);
      font-size: 15px;
      font-weight: 500;
      line-height: 22px;
    }

    p {
      margin: 0;
    }

    .anticon {
      margin-top: 3px;
      color: var(--sp-color-text-tertiary);
    }
  }

  .chip-group {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    max-height: 74px;
    padding: 2px;
    margin: -2px;
    overflow-y: auto;
  }

  .chip-group .chip {
    align-items: center;
    height: 30px;
    margin: 0;
    padding: 0 10px;
    color: var(--sp-color-text-primary);
    white-space: nowrap;
    background-color: var(--sp-color-fill-subtle);
    border: 1px solid transparent;
    border-radius: 999px;
    transition:
      background-color 0.2s ease,
      border-color 0.2s ease;
  }

  .chip-label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: 180px;
    overflow: hidden;
    font-weight: 500;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .chip-tag {
    flex-shrink: 0;
    margin-right: 0;
    font-size: 11px;
    line-height: 18px;
    // SpATag 根元素带 scoped 属性，直接命中即可，不需要 :deep。
  }

  .chip-group .chip:hover,
  .chip-group .chip.ant-checkbox-wrapper-checked {
    background-color: rgb(var(--sp-primary-rgb-1));
    border-color: var(--sp-color-fill-selected);
  }

  .security-option-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 500;
  }

  .protocol-fact {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 16px;
    background-color: var(--sp-color-fill-subtle);
    border-radius: 6px;

    > div {
      min-width: 0;
    }

    .fact-title {
      display: block;
      font-weight: 500;
      line-height: 22px;
    }

    p {
      margin: 2px 0 0;
      color: var(--sp-color-text-secondary);
      font-size: 13px;
      line-height: 20px;
    }
  }

  .callback-grid {
    row-gap: 0;
  }
</style>

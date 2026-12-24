<template>
  <section class="application-scope-policy">
    <div class="section-heading">
      <div>
        <h3>Scope 授权策略</h3>
        <SpATypographyText
          >按 Scope 配置授权确认行为。标记为强制确认的 Scope（离线访问、目录敏感项）始终需要用户二次授权，无法自动批准。</SpATypographyText
        >
      </div>
      <SpAButton type="primary" :loading="saving" :disabled="!dirty" @click="save">
        <template #icon><SpIcon name="icon-save" /></template>
        保存 Scope 策略
      </SpAButton>
    </div>

    <div class="trust-bar">
      <span class="trust-label">信任级别</span>
      <SpARadioGroup v-model:value="trustLevel" option-type="button" size="small">
        <SpARadioButton value="trusted">可信客户端</SpARadioButton>
        <SpARadioButton value="standard">标准</SpARadioButton>
      </SpARadioGroup>
      <SpATypographyText>可信客户端自动批准所有非敏感 Scope；敏感 Scope 不受影响。</SpATypographyText>
    </div>

    <SpASpin :spinning="Boolean(loading)" style="display: block">
      <div v-if="rows.length" class="scope-list">
        <div v-for="row in rows" :key="row.scopeCode" class="scope-row">
          <div class="scope-info">
            <SpATag :color="row.scopeType === 'STANDARD' ? 'blue' : 'orange'">{{
              row.scopeType === 'STANDARD' ? '标准' : '自定义'
            }}</SpATag>
            <span class="scope-name">{{ row.scopeName }}</span>
            <span class="scope-code">{{ row.scopeCode }}</span>
          </div>
          <div class="scope-action">
            <template v-if="row.locked">
              <SpATooltip :title="row.lockReason">
                <!-- antdv-next 的 Tag 只渲染默认插槽的第一个子节点（源码 filterEmpty(slots.default())[0]）：
                     图标 + 文案必须拆成 #icon 插槽与文本，否则文案会被静默丢弃。 -->
                <SpATag color="red" bordered>
                  <template #icon><SpIcon name="icon-lock" /></template>
                  {{ row.lockReason }}
                </SpATag>
              </SpATooltip>
            </template>
            <template v-else>
              <SpASwitch v-model:checked="row.autoApprove" checked-children="自动授权" un-checked-children="需确认" />
            </template>
          </div>
        </div>
      </div>
      <SpAEmpty v-else description="该客户端尚未分配任何 Scope，请先在上方「授权配置」中勾选 Scope。" />
    </SpASpin>
  </section>
</template>

<script lang="ts" setup>
  import { computed, ref, watchEffect } from 'vue';
  import { message as Message } from 'antdv-next';

  import {
    getClientByAppId,
    listClientScopes,
    oauthScopeList,
    saveClientScope,
    updateClientScope,
    type OauthScopeView,
  } from '@/api/application';

  interface ScopeRow {
    scopeCode: string;
    scopeName: string;
    scopeType: string;
    locked: boolean;
    lockReason: string;
    autoApprove: boolean;
    associationId?: number;
    savedAutoApprove: boolean;
  }

  const props = defineProps<{ open?: boolean; data: string }>();

  const loading = ref(false);
  const saving = ref(false);
  const rows = ref<ScopeRow[]>([]);

  // 离线访问 scope 由 OIDC 规范强制要求二次确认（RFC 6749 / OIDC core 5.4），策略后端同样硬编码排除。
  const OFFLINE_ACCESS = 'offline_access';

  const isLocked = (scope: OauthScopeView): { locked: boolean; reason: string } => {
    if (scope.scopeCode === OFFLINE_ACCESS) {
      return { locked: true, reason: 'OIDC 规范强制确认' };
    }
    if (scope.consentRequired) {
      return { locked: true, reason: '目录强制确认' };
    }
    if (scope.displayOnConsent === false) {
      return { locked: true, reason: '目录已设为自动批准' };
    }
    return { locked: false, reason: '' };
  };

  const editableRows = computed(() => rows.value.filter((r) => !r.locked));

  // 信任级别根据可编辑 Scope 的聚合状态派生：全部自动授权=可信，否则=标准
  const trustLevel = computed<'trusted' | 'standard'>({
    get: () => {
      const editable = editableRows.value;
      if (!editable.length) return 'standard';
      return editable.every((r) => r.autoApprove) ? 'trusted' : 'standard';
    },
    set: (val: 'trusted' | 'standard') => {
      editableRows.value.forEach((r) => {
        r.autoApprove = val === 'trusted';
      });
    },
  });

  const dirty = computed(() => rows.value.some((r) => r.autoApprove !== r.savedAutoApprove));

  const load = async () => {
    if (!props.open || !props.data) return;
    loading.value = true;
    try {
      const [catalog, client, associations] = await Promise.all([
        oauthScopeList({ status: true }),
        getClientByAppId({ appId: props.data }),
        listClientScopes({ appId: props.data }),
      ]);
      const catalogMap = new Map<string, OauthScopeView>();
      (catalog || []).forEach((s: OauthScopeView) => catalogMap.set(s.scopeCode, s));
      const assocMap = new Map<string, { id: number; autoApprove: boolean }>();
      (associations || []).forEach((a) => assocMap.set(a.scopeCode, { id: a.id, autoApprove: !!a.autoApprove }));
      // 客户端当前可请求的 Scope（来源：legacy client.scopes，运行时仍由 ApolloRegisteredClientRepository 读取）
      const clientScopes: string[] =
        client.scopeCodeList || client.scopeList || (client.scopes ? String(client.scopes).split(' ') : []) || [];
      rows.value = clientScopes
        .filter((code) => code)
        .map((code) => {
          const catalogScope = catalogMap.get(code);
          const lock = isLocked(catalogScope || { scopeCode: code, scopeName: code, scopeType: 'CUSTOM' });
          const assoc = assocMap.get(code);
          return {
            scopeCode: code,
            scopeName: catalogScope?.scopeName || code,
            scopeType: catalogScope?.scopeType || 'CUSTOM',
            locked: lock.locked,
            lockReason: lock.reason,
            autoApprove: lock.locked ? false : !!assoc?.autoApprove,
            associationId: assoc?.id,
            savedAutoApprove: lock.locked ? false : !!assoc?.autoApprove,
          };
        });
    } finally {
      loading.value = false;
    }
  };

  // 同步单个 Scope 行：关联行表示客户端可请求的 Scope；autoApprove 只决定是否免确认。
  const syncRow = async (row: ScopeRow) => {
    if (row.locked) return;
    if (!row.associationId) {
      await saveClientScope({ appId: props.data, scopeCode: row.scopeCode, autoApprove: row.autoApprove });
      row.associationId = undefined;
    } else if (row.autoApprove !== row.savedAutoApprove) {
      await updateClientScope({ id: row.associationId, appId: props.data, scopeCode: row.scopeCode, autoApprove: row.autoApprove });
    }
    row.savedAutoApprove = row.autoApprove;
  };

  const save = async () => {
    saving.value = true;
    try {
      await rows.value.reduce((chain, row) => chain.then(() => syncRow(row)), Promise.resolve());
      Message.success('Scope 授权策略已保存');
      await load();
    } finally {
      saving.value = false;
    }
  };

  watchEffect(() => {
    if (props.open) load();
  });
</script>

<style scoped lang="less">
  .application-scope-policy {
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
  .trust-bar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    margin-bottom: 16px;
    background-color: var(--sp-color-fill-subtle);
    border-radius: 4px;
  }
  .trust-label {
    font-weight: 500;
    white-space: nowrap;
  }
  .scope-list {
    border: 1px solid var(--sp-color-border-default);
    border-radius: 4px;
    overflow: hidden;
  }
  .scope-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 10px 16px;
    border-bottom: 1px solid var(--sp-color-border-default);
    &:last-child {
      border-bottom: none;
    }
  }
  .scope-info {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .scope-name {
    font-weight: 500;
  }
  .scope-code {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    font-family: monospace;
  }
  .scope-action {
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }
  @media (max-width: 768px) {
    .section-heading {
      flex-direction: column;
    }
    .trust-bar {
      flex-wrap: wrap;
    }
    .scope-row {
      flex-direction: column;
      align-items: flex-start;
    }
  }
</style>

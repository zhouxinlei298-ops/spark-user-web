<template>
  <div class="config-drift">
    <SpAlert
      type="warning"
      show-icon
      class="page-alert"
      title="体检只读，判定复用运行期同一套准入规则；修复分「生成计划 → 携带指纹执行」两步，目标值只能来自部署可信域派生结果，页面不提供自由编辑域名的入口。标记为 BLOCKED 的项需要人工判断归属，不会被自动改写。"
    />

    <SpACard>
      <div class="toolbar">
        <div>
          <div class="toolbar-title">客户端配置漂移体检</div>
          <div class="toolbar-subtitle">跨租户只读扫描回调地址与 Passkey RP 配置</div>
        </div>
        <SpAButton type="primary" :loading="scanning" @click="scan">开始扫描</SpAButton>
      </div>

      <SpASpace v-if="result" class="summary">
        <SpAStatistic title="一致" :value="result.okCount" />
        <SpAStatistic title="可修复漂移" :value="result.driftCount" />
        <SpAStatistic title="需人工处理" :value="result.blockedCount" />
      </SpASpace>

      <SpASpin :spinning="scanning" class="result-spin">
        <SpAEmpty v-if="!result" description="尚未扫描" />
        <template v-else>
          <SpASpace class="filters" wrap>
            <SpASelect
              v-model:value="categoryFilter"
              placeholder="类别"
              allow-clear
              style="width: 200px"
              :options="categoryFilterOptions"
            />
            <SpASelect v-model:value="verdictFilter" placeholder="判定" allow-clear style="width: 160px" :options="verdictFilterOptions" />
            <SpAButton v-for="category in fixableCategories" :key="category" size="small" @click="generatePlan(category)">
              生成「{{ categoryLabel(category) }}」计划
            </SpAButton>

            <SpATable :data-source="filteredItems" :pagination="false" row-key="rowKey" size="small" :columns="migratedTableColumns10">
              <template #bodyCell="{ record, column }">
                <template v-if="column.key === 'column_0_1'">
                  {{ record.tenantId || '—（部署级）' }}
                </template>
                <template v-if="column.key === 'column_1_2'">
                  {{ record.appId || '—' }}
                </template>
                <template v-if="column.key === 'column_2_3'">
                  {{ categoryLabel(record.category) }}
                </template>
                <template v-if="column.key === 'column_5_4'">
                  {{ record.targetValue || '—' }}
                </template>
                <template v-if="column.key === 'column_6_5'">
                  <SpATag :color="verdictColor(record.verdict)">{{ verdictLabel(record.verdict) }}</SpATag>
                </template>
                <template v-if="column.key === 'column_8_6'">
                  {{ record.autoFixable ? '可自动修复' : '需人工处理' }}
                </template>
              </template>
            </SpATable>
          </SpASpace>
        </template>
      </SpASpin>
    </SpACard>

    <SpAModal
      v-model:open="planVisible"
      :title="`修复计划：${planCategoryLabel}`"
      :width="900"
      :ok-text="'确认执行'"
      :confirm-loading="applying"
      @ok="applyPlan"
    >
      <SpAlert
        type="info"
        show-icon
        class="plan-alert"
        :title="`dry-run 结果：共 ${plan?.changes?.length || 0} 行变更。执行时会核对计划指纹，环境变化后指纹不匹配即拒绝执行。`"
      />
      <div class="muted">计划指纹：{{ plan?.fingerprint }}</div>
      <!-- 回调地址这类类别一次可产出几十行变更：限制表体最大高度（表头保持可见），
           避免弹框高度被表格撑到占满整屏。 -->
      <SpATable
        :data-source="plan?.changes || []"
        :pagination="false"
        :scroll="{ y: 360 }"
        row-key="rowKey"
        size="small"
        :columns="migratedTableColumns15"
      >
      </SpATable>
      <SpAlert
        v-if="plan?.blocked?.length"
        type="warning"
        show-icon
        class="plan-alert"
        :title="`本次扫描还有 ${plan?.blocked?.length} 项标记为 BLOCKED，不会被自动改写。`"
      />

      <SpATable
        v-if="applyResult"
        class="apply-result"
        :data-source="applyResult.rows"
        :pagination="false"
        :scroll="{ y: 220 }"
        row-key="rowKey"
        size="small"
        :columns="migratedTableColumns19"
      >
        <template #bodyCell="{ record, column }">
          <template v-if="column.key === 'column_17_1'">
            <SpATag :color="record.success ? 'success' : 'red'">{{ record.success ? '成功' : '失败' }}</SpATag>
          </template>
        </template>
      </SpATable>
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
  </div>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue';
  import { message as Message } from 'antdv-next';
  import {
    applyClientConfigDrift,
    planClientConfigDrift,
    scanClientConfigDrift,
    type ClientConfigDriftApplyResult,
    type ClientConfigDriftCategory,
    type ClientConfigDriftPlan,
    type ClientConfigDriftScanResult,
    type ClientConfigDriftVerdict,
  } from '@/api/client-config-drift';
  import { SENSITIVE_OPERATION_SCENES } from '@/api/sensitive-operation';
  import MfaVerifyModal from '@/components/MfaVerifyModal/index.vue';
  import { useMfaAction } from '@/composables/useMfaAction';

  const mfa = useMfaAction();

  const migratedTableColumns19 = [
    {
      title: '字段',
      dataIndex: 'field',
      width: 200,
      key: 'column_15_1',
    },
    {
      title: '新值',
      dataIndex: 'newValue',
      key: 'column_16_1',
    },
    {
      title: '结果',
      width: 100,
      key: 'column_17_1',
    },
    {
      title: '说明',
      dataIndex: 'message',
      key: 'column_18_2',
    },
  ] as any[];
  const migratedTableColumns15 = [
    {
      title: '租户',
      dataIndex: 'tenantId',
      width: 120,
      key: 'column_10_1',
    },
    {
      title: '应用',
      dataIndex: 'appId',
      width: 130,
      key: 'column_11_1',
    },
    {
      title: '字段',
      dataIndex: 'field',
      width: 200,
      key: 'column_12_1',
    },
    {
      title: '旧值',
      dataIndex: 'oldValue',
      key: 'column_13_1',
    },
    {
      title: '新值',
      dataIndex: 'newValue',
      key: 'column_14_1',
    },
  ] as any[];
  const migratedTableColumns10 = [
    {
      title: '租户',
      dataIndex: 'tenantId',
      width: 130,
      key: 'column_0_1',
    },
    {
      title: '应用',
      dataIndex: 'appId',
      width: 150,
      key: 'column_1_2',
    },
    {
      title: '类别',
      width: 150,
      key: 'column_2_3',
    },
    {
      title: '字段',
      dataIndex: 'field',
      width: 220,
      key: 'column_3_4',
    },
    {
      title: '当前值',
      dataIndex: 'currentValue',
      key: 'column_4_4',
    },
    {
      title: '建议目标值',
      dataIndex: 'targetValue',
      key: 'column_5_4',
    },
    {
      title: '判定',
      width: 110,
      key: 'column_6_5',
    },
    {
      title: '建议动作',
      dataIndex: 'suggestedAction',
      width: 260,
      key: 'column_7_6',
    },
    {
      title: '是否可自动修复',
      width: 150,
      key: 'column_8_6',
    },
    {
      title: '原因',
      dataIndex: 'reason',
      key: 'column_9_7',
    },
  ] as any[];

  const categories: ClientConfigDriftCategory[] = ['REDIRECT_URI', 'PASSKEY_RP', 'DEPLOYMENT_ISSUER'];
  const verdicts: ClientConfigDriftVerdict[] = ['OK', 'DRIFT', 'BLOCKED'];
  const categoryLabels: Record<ClientConfigDriftCategory, string> = {
    REDIRECT_URI: '回调地址',
    PASSKEY_RP: 'Passkey RP',
    DEPLOYMENT_ISSUER: '部署 issuer',
  };
  const verdictLabels: Record<ClientConfigDriftVerdict, string> = {
    OK: '一致',
    DRIFT: '可修复漂移',
    BLOCKED: '需人工处理',
  };

  const scanning = ref(false);
  const applying = ref(false);
  const result = ref<ClientConfigDriftScanResult>();
  // Select 必须走 options 数据驱动：antdv-next 下子节点式 option 不产生选项。
  const categoryFilterOptions = computed(() => categories.map((category) => ({ value: category, label: categoryLabels[category] })));
  const verdictFilterOptions = computed(() => verdicts.map((verdict) => ({ value: verdict, label: verdictLabels[verdict] })));

  const categoryFilter = ref<ClientConfigDriftCategory | undefined>();
  const verdictFilter = ref<ClientConfigDriftVerdict | undefined>();
  const planVisible = ref(false);
  const plan = ref<ClientConfigDriftPlan>();
  const planCategory = ref<ClientConfigDriftCategory>();
  const applyResult = ref<ClientConfigDriftApplyResult>();

  const items = computed(() => result.value?.items || []);
  const filteredItems = computed(() =>
    items.value
      .filter((item) => !categoryFilter.value || item.category === categoryFilter.value)
      .filter((item) => !verdictFilter.value || item.verdict === verdictFilter.value)
      .map((item, index) => ({ ...item, rowKey: `${item.category}-${item.tenantId}-${item.appId}-${item.field}-${index}` })),
  );
  const fixableCategories = computed(() =>
    categories.filter((category) => items.value.some((item) => item.category === category && item.autoFixable)),
  );
  const planCategoryLabel = computed(() => (planCategory.value ? categoryLabels[planCategory.value] : ''));

  const categoryLabel = (category: ClientConfigDriftCategory) => categoryLabels[category] || String(category);
  const verdictLabel = (verdict: ClientConfigDriftVerdict) => verdictLabels[verdict] || String(verdict);
  const verdictColors: Record<ClientConfigDriftVerdict, string> = {
    OK: 'success',
    DRIFT: 'orange',
    BLOCKED: 'red',
  };
  const verdictColor = (verdict: ClientConfigDriftVerdict) => verdictColors[verdict] || 'default';

  const scan = async () => {
    scanning.value = true;
    try {
      result.value = await scanClientConfigDrift();
      applyResult.value = undefined;
    } catch {
      result.value = undefined;
    } finally {
      scanning.value = false;
    }
  };

  const generatePlan = async (category: ClientConfigDriftCategory) => {
    try {
      plan.value = await planClientConfigDrift([category]);
      planCategory.value = category;
      applyResult.value = undefined;
      planVisible.value = true;
      if (!plan.value?.changes?.length) {
        Message.info('该类别的可修复漂移已为 0，无需变更');
      }
    } catch {
      // 请求拦截器负责展示错误
    }
  };

  const applyPlan = async () => {
    if (!plan.value?.fingerprint || !planCategory.value) {
      Message.warning('请先生成计划');
      return;
    }
    const fingerprint = plan.value?.fingerprint;
    const driftCategories = planCategory.value ? [planCategory.value] : [];
    if (!fingerprint || driftCategories.length === 0) {
      Message.warning('请先生成计划');
      return;
    }
    applying.value = true;
    try {
      // 051 M2：漂移一键修复需步进验证；categories 以排序逗号串参与哈希（与后端守卫同一序列化）。
      const applied = await mfa.runWithMfa<Awaited<ReturnType<typeof applyClientConfigDrift>>>({
        scene: SENSITIVE_OPERATION_SCENES.CLIENT_CONFIG_DRIFT_APPLY,
        operationReference: fingerprint,
        params: {
          fingerprint,
          categories: [...driftCategories].sort().join(','),
        },
        action: () => applyClientConfigDrift(fingerprint, driftCategories),
        onConflict: () => {
          scan();
        },
      });
      if (applied === undefined) {
        return;
      }
      applyResult.value = applied;
      if (applyResult.value.failedCount > 0) {
        Message.warning(`执行完成：成功 ${applyResult.value.appliedCount} 行，失败 ${applyResult.value.failedCount} 行`);
      } else {
        Message.success(`执行完成：成功 ${applyResult.value.appliedCount} 行`);
      }
      await scan();
    } catch {
      // 指纹不匹配等错误由请求拦截器展示
    } finally {
      applying.value = false;
    }
  };
</script>

<style scoped lang="less">
  .config-drift {
    width: 100%;
  }

  .page-alert {
    margin-bottom: 16px;
  }

  .toolbar {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 16px;
  }

  .toolbar-title {
    color: var(--sp-color-text-primary);
    font-size: 16px;
    line-height: 24px;
  }

  .toolbar-subtitle {
    margin-top: 4px;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
  }

  .summary {
    margin-bottom: 16px;
  }

  .filters {
    margin-bottom: 12px;
  }

  .plan-alert {
    margin-bottom: 12px;
  }

  .muted {
    margin-bottom: 12px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    word-break: break-all;
  }

  .apply-result {
    margin-top: 16px;
  }

  .result-spin {
    display: block;
  }
</style>

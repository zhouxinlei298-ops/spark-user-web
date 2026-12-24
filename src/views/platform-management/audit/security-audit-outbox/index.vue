<template>
  <div class="security-audit-outbox-page">
    <SpAlert
      type="info"
      show-icon
      title="本页面展示 IAM 安全审计 Outbox 的数据库状态快照，不展示任何审计事件内容。Prometheus 指标与告警路由仍是跨节点观测和告警的权威来源。"
    />

    <SpAlert v-if="deadLetterCritical" type="error" show-icon title="DEAD_LETTER 大于 0，需立即按安全审计值班流程处理。" />
    <SpAlert
      v-else-if="backlogWarning"
      type="warning"
      show-icon
      title="PENDING / RETRY 积压持续存在时，请结合 Prometheus 告警和投递失败日志排查。"
    />

    <SpACard>
      <div class="snapshot-toolbar">
        <SpASpace>
          <span class="snapshot-title">Outbox 状态快照</span>
          <SpATag v-if="snapshot" color="default">生成时间：{{ formatTime(snapshot.generatedAt) }}</SpATag>
        </SpASpace>
        <SpAButton type="primary" :loading="Boolean(loading)" @click="fetchMetrics">手动刷新</SpAButton>
      </div>

      <SpASpin :spinning="Boolean(loading)" class="status-spin">
        <div class="status-grid">
          <SpACard v-for="item in statusCards" :key="item.key" :class="`status-card ${item.className}`">
            <SpAStatistic :value="snapshot ? snapshot[item.key] : 0" show-group-separator>
              <template #title>
                <span class="status-head">
                  <span class="status-title">{{ item.label }}</span>
                  <!-- 保留原始枚举，便于与 Prometheus 指标、投递日志和告警路由对齐。 -->
                  <span class="status-code">{{ item.code }}</span>
                </span>
              </template>
            </SpAStatistic>
            <div class="status-help">{{ item.help }}</div>
          </SpACard>
        </div>
      </SpASpin>
    </SpACard>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue';
  import { getSecurityAuditOutboxMetrics, type SecurityAuditOutboxMetrics } from '@/api/security-audit-outbox';

  type StatusKey = keyof Pick<
    SecurityAuditOutboxMetrics,
    'pendingCount' | 'processingCount' | 'retryCount' | 'sentCount' | 'deadLetterCount'
  >;

  interface StatusCard {
    key: StatusKey;
    /** 中文状态名，用于卡片主标题。 */
    label: string;
    /** 后端状态枚举，作为次要标识保留，便于与 Prometheus 指标 / 日志对齐。 */
    code: string;
    help: string;
    className: string;
  }

  const loading = ref(false);
  const snapshot = ref<SecurityAuditOutboxMetrics>();

  const statusCards: StatusCard[] = [
    {
      key: 'pendingCount',
      label: '待投递',
      code: 'PENDING',
      help: '等待首次投递',
      className: 'status-pending',
    },
    {
      key: 'processingCount',
      label: '处理中',
      code: 'PROCESSING',
      help: '已被消费节点认领',
      className: 'status-processing',
    },
    {
      key: 'retryCount',
      label: '重试中',
      code: 'RETRY',
      help: '等待失败重试',
      className: 'status-retry',
    },
    {
      key: 'sentCount',
      label: '已投递',
      code: 'SENT',
      help: '已成功写入安全审计存储',
      className: 'status-sent',
    },
    {
      key: 'deadLetterCount',
      label: '死信',
      code: 'DEAD_LETTER',
      help: '超过重试上限，需人工恢复',
      className: 'status-dead-letter',
    },
  ];

  const deadLetterCritical = computed(() => (snapshot.value?.deadLetterCount ?? 0) > 0);
  const backlogWarning = computed(() => (snapshot.value?.pendingCount ?? 0) + (snapshot.value?.retryCount ?? 0) > 0);

  const fetchMetrics = async () => {
    loading.value = true;
    try {
      snapshot.value = await getSecurityAuditOutboxMetrics();
    } catch {
      // 请求拦截器负责展示错误；保留最后一次有效快照。
    } finally {
      loading.value = false;
    }
  };

  const formatTime = (value: string) => value.replace('T', ' ');

  onMounted(() => {
    fetchMetrics();
  });
</script>

<style scoped lang="less">
  .security-audit-outbox-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 12px;
  }

  .snapshot-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;
  }

  .snapshot-title {
    font-size: 16px;
    font-weight: 600;
  }

  .status-spin {
    display: block;
    width: 100%;
  }

  /* 中文名 + 原始枚举各占一行，保证五张卡片的数字与说明行严格对齐（不随文案长度换行）。 */
  .status-head {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
  }

  .status-title {
    font-weight: 500;
  }

  .status-code {
    padding: 0 4px;
    font-size: 11px;
    line-height: 16px;
    color: var(--sp-color-text-tertiary);
    background-color: var(--sp-color-fill-selected);
    border-radius: 2px;
  }

  .status-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 12px;
  }

  .status-card {
    border-top: 3px solid var(--sp-color-border-default);
  }

  .status-pending {
    border-top-color: var(--sp-warning-6);
  }

  .status-processing {
    border-top-color: rgb(var(--sp-primary-rgb-6));
  }

  .status-retry {
    border-top-color: var(--sp-color-category-gold);
  }

  .status-sent {
    border-top-color: var(--sp-success-6);
  }

  .status-dead-letter {
    border-top-color: var(--sp-danger-6);
  }

  .status-help {
    margin-top: 8px;
    font-size: 12px;
    color: var(--sp-color-text-tertiary);
  }

  @media (max-width: 1200px) {
    .status-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @media (max-width: 768px) {
    .status-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>

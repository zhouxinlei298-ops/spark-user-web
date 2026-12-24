<template>
  <div class="pf-console">
    <SpAlert
      type="info"
      :show-icon="true"
      title='当前租户可按流程类型选择"继承平台默认"或"自定义编排"。自定义流程通过草稿编辑、校验、发布生效。'
    />

    <SpASpin :spinning="Boolean(loading)" style="width: 100%">
      <!-- 概览卡片即过滤器：点击按模式/草稿过滤表格，不另设筛选按钮。 -->
      <div class="pf-summary">
        <div
          v-for="tile in filterTiles"
          :key="tile.key"
          class="pf-tile"
          :class="{ 'is-active': filterMode === tile.key }"
          role="button"
          tabindex="0"
          :aria-pressed="filterMode === tile.key"
          @click="filterMode = tile.key"
          @keydown.enter.prevent="filterMode = tile.key"
          @keydown.space.prevent="filterMode = tile.key"
        >
          <i class="pf-tile__icon" :class="`pf-tile__icon--${tile.tone}`"><SpIcon :name="tile.icon" /></i>
          <div class="pf-tile__body">
            <b>{{ tile.count }}</b>
            <span>{{ tile.label }}</span>
          </div>
        </div>
      </div>

      <div class="pf-toolbar">
        <span class="pf-count"
          >共 <b>{{ filteredSelections.length }}</b> 个流程类型</span
        >
        <SpAInputSearch v-model:value="searchText" class="pf-search" placeholder="搜索流程类型 / Flow Key" allow-clear />
      </div>

      <!-- 一行一个 flowType；横向滚动只出现在表格容器内。 -->
      <div class="pf-table-wrap">
        <SpATable :data-source="filteredSelections" :columns="tableColumns" :pagination="false" row-key="flowType" :scroll="{ x: 1000 }">
          <template #bodyCell="{ record, column }">
            <template v-if="column.key === 'flowType'">
              <div class="pf-type-cell">
                <i class="pf-type-cell__icon"><SpIcon name="BranchesOutlined" /></i>
                <b class="pf-type-cell__name">{{ record.flowType }}</b>
              </div>
            </template>
            <template v-else-if="column.key === 'mode'">
              <!-- 继承默认 = 中性 tag；自定义 = 主色 tag（antdv-next Tag 无 primary 预设，token 落 scoped）。 -->
              <SpATag v-if="record.selectionMode === 'CUSTOM'" class="pf-mode-tag">自定义</SpATag>
              <SpATag v-else>继承默认</SpATag>
            </template>
            <template v-else-if="column.key === 'effectiveKey'">
              <code v-if="record.customFlowKey" class="pf-mono">{{ record.customFlowKey }}</code>
              <span v-else class="pf-hint">平台默认</span>
            </template>
            <template v-else-if="column.key === 'drafts'">
              <button v-if="draftCountOf(record.flowType)" class="pf-draft-link" type="button" @click="openDraftDrawer(record.flowType)">
                {{ draftCountOf(record.flowType) }} 个草稿
              </button>
              <span v-else class="pf-hint">—</span>
            </template>
            <template v-else-if="column.key === 'actions'">
              <SpAButton type="text" size="small" color="primary" variant="text" @click="handleViewFlow(record.flowType)"
                >查看流程</SpAButton
              >
              <SpAButton
                v-if="record.selectionMode === 'CUSTOM'"
                type="text"
                size="small"
                color="primary"
                variant="text"
                :loading="simulatorLoading"
                @click="handleDiff(record.flowType)"
                >比较默认</SpAButton
              >
              <SpAPopconfirm
                v-if="record.selectionMode === 'CUSTOM'"
                title="恢复为平台默认？历史自定义版本将保留。"
                @confirm="handleRestore(record.flowType)"
              >
                <SpAButton type="text" size="small" class="warning-text">恢复默认</SpAButton>
              </SpAPopconfirm>
              <!-- 创建草稿入口：仅继承默认或无草稿时；customize 幂等，有草稿即继续编辑。 -->
              <SpAButton
                v-if="showCustomizeEntry(record.selectionMode, record.flowType)"
                type="text"
                size="small"
                color="primary"
                variant="text"
                @click="handleCustomize(record.flowType)"
              >
                {{ draftCountOf(record.flowType) ? '继续编辑草稿' : '＋ 创建草稿' }}
              </SpAButton>
            </template>
          </template>
        </SpATable>
      </div>
    </SpASpin>

    <!-- 草稿抽屉：每份草稿一张条目卡，与平台默认 Flow 页同形态。 -->
    <SpADrawer :open="drawerVisible" :size="560" :title="drawerTitle" placement="right" unmount-on-close @close="drawerVisible = false">
      <template v-if="drawerFlowType">
        <div v-for="draft in drawerDrafts" :key="String(draft.id)" class="pf-draft-item">
          <header class="pf-draft-item__head">
            <b class="pf-draft-item__version">v{{ draft.version }}</b>
            <SpATag color="processing">待发布</SpATag>
            <div class="pf-draft-item__ops">
              <SpAButton type="text" size="small" @click="handleEditDraft(draft.id)">编辑</SpAButton>
              <SpAButton type="text" size="small" @click="handleValidateDraft(draft.id)">校验</SpAButton>
              <!-- 租户草稿发布沿用现有直接发布链路（敏感操作场景注册表无租户 Flow 场景）。 -->
              <SpAButton type="text" size="small" color="primary" variant="text" @click="handlePublishDraft(draft)">发布</SpAButton>
              <SpAPopconfirm
                title="确定删除该租户草稿？此操作不可恢复。"
                :ok-button-props="DANGER_OK_BUTTON_PROPS"
                ok-text="删除"
                @confirm="handleDeleteDraft(draft.id)"
              >
                <SpAButton type="text" size="small" danger>删除</SpAButton>
              </SpAPopconfirm>
            </div>
          </header>
          <dl class="pf-draft-item__grid">
            <div>
              <dt>校验结果</dt>
              <dd>
                <SpATag v-if="draftValidation[String(draft.id)] === 'pass'" color="success">校验通过</SpATag>
                <SpATag v-else-if="draftValidation[String(draft.id)] === 'fail'" danger>校验失败</SpATag>
                <SpATag v-else color="warning">未校验</SpATag>
              </dd>
            </div>
            <div>
              <dt>初始编排</dt>
              <dd>—</dd>
            </div>
            <div>
              <dt>更新时间</dt>
              <dd>{{ draft.publishedAt || '—' }}</dd>
            </div>
          </dl>
        </div>
        <div class="pf-tip">草稿独立于当前生效流程，编辑与校验不影响线上流程；发布后原子切换租户生效编排。</div>
      </template>
    </SpADrawer>

    <SpAModal
      :open="draftModalVisible"
      :width="1000"
      :title="`租户草稿编辑 - ${currentDraft?.flowType || ''}`"
      :footer="false"
      modal-animation-name="none"
      body-class="tenant-draft-editor-modal-body"
      :styles="{ body: { maxHeight: 'calc(100vh - 160px)', overflowY: 'auto' } }"
      unmount-on-close
      @cancel="draftModalVisible = false"
    >
      <DraftEditor v-if="currentDraft" :draft="currentDraft" scope="tenant" @saved="handleDraftSaved" />
    </SpAModal>

    <!-- 比较默认保留弹窗对比形态；「查看流程」跳转完整拓扑查看器。 -->
    <FlowSimulatorModal
      :open="simulatorVisible"
      :flow="simulatorFlow"
      :comparison-flow="comparisonFlow"
      :title="simulatorTitle"
      :topology-query="simulatorTopologyQuery"
      @update:open="handleSimulatorVisibleChange"
    />
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import { message as Message } from 'antdv-next';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';

  import { useLoading } from '@sparkzxl/ui-components';
  import { useUserStore } from '@/store';
  import {
    getSelections,
    getDrafts,
    getDraft,
    customize,
    restoreDefault,
    diffWithDefault,
    getResolvedGraph,
    validateDraft,
    publishDraft,
    deleteDraft,
    type TenantFlowSelection,
    type TenantDraftDetail,
    type TenantFlowVersion,
  } from '@/api/tenant-flow';
  import { getVersionGraph } from '@/api/platform-flow';
  import type { SnowflakeId } from '@/api/ids';
  import DraftEditor from '@/views/flow/platform-flow/components/DraftEditor.vue';
  import FlowSimulatorModal from '@/views/flow/components/flow-simulator/FlowSimulatorModal.vue';
  import type { FlowGraph } from '@/views/flow/components/flow-simulator/types';
  import { buildTopologyViewerUrl } from '@/views/flow/components/flow-simulator/flow-topology-link';

  const userStore = useUserStore();
  const { loading, setLoading } = useLoading(false);
  const selections = ref<TenantFlowSelection[]>([]);
  const drafts = ref<TenantFlowVersion[]>([]);
  const draftModalVisible = ref(false);
  const currentDraft = ref<TenantDraftDetail | null>(null);
  const simulatorVisible = ref(false);
  const simulatorLoading = ref(false);
  const simulatorFlow = ref<FlowGraph | null>(null);
  const comparisonFlow = ref<FlowGraph | null>(null);
  const simulatorTitle = ref<string>();
  const simulatorTopologyQuery = ref<{ draftId?: string; tenantId?: string } | null>(null);

  // tenantId 必须取自当前登录租户，不允许 'master' 回退；Header 由统一请求层处理。
  const tenantId = computed(() => userStore.tenantId);

  type FilterMode = 'all' | 'inherited' | 'custom' | 'drafted';

  const filterMode = ref<FilterMode>('all');
  const searchText = ref('');

  const tableColumns = [
    { title: 'Flow 类型', dataIndex: 'flowType', key: 'flowType', width: 220 },
    { title: '配置模式', key: 'mode', width: 120 },
    { title: '生效 Key', key: 'effectiveKey', width: 220 },
    { title: '草稿', key: 'drafts', width: 110 },
    { title: '操作', key: 'actions', width: 300, fixed: 'right' },
  ] as any[];

  // 草稿的校验结果为本次会话的前端本地状态：后端草稿契约没有对应持久化字段。
  const draftValidation = ref<Record<string, 'pass' | 'fail'>>({});

  const fetchData = async () => {
    if (!tenantId.value) return;
    setLoading(true);
    try {
      const [selectionData, draftData] = await Promise.all([getSelections(), getDrafts()]);
      selections.value = selectionData;
      drafts.value = draftData;
    } finally {
      setLoading(false);
    }
  };
  fetchData();

  const draftCountOf = (flowType: string) => drafts.value.filter((draft) => draft.flowType === flowType).length;

  const filterTiles = computed<{ key: FilterMode; label: string; tone: string; icon: string; count: number }[]>(() => [
    { key: 'all', label: '全部 Flow 类型', tone: 'primary', icon: 'BranchesOutlined', count: selections.value.length },
    {
      key: 'inherited',
      label: '继承默认',
      tone: 'success',
      icon: 'ShareAltOutlined',
      count: selections.value.filter((s) => s.selectionMode === 'INHERIT_DEFAULT').length,
    },
    {
      key: 'custom',
      label: '自定义',
      tone: 'warning',
      icon: 'HighlightOutlined',
      count: selections.value.filter((s) => s.selectionMode === 'CUSTOM').length,
    },
    {
      key: 'drafted',
      label: '有草稿',
      tone: 'danger',
      icon: 'EditOutlined',
      count: selections.value.filter((s) => draftCountOf(s.flowType) > 0).length,
    },
  ]);

  const filteredSelections = computed(() => {
    const keyword = searchText.value.trim().toLowerCase();
    return selections.value.filter((selection) => {
      if (filterMode.value === 'inherited' && selection.selectionMode !== 'INHERIT_DEFAULT') return false;
      if (filterMode.value === 'custom' && selection.selectionMode !== 'CUSTOM') return false;
      if (filterMode.value === 'drafted' && !draftCountOf(selection.flowType)) return false;
      if (!keyword) return true;
      return [selection.flowType, selection.customFlowKey ?? ''].some((value) => value.toLowerCase().includes(keyword));
    });
  });

  // ---- 操作列条件渲染 ----

  // 创建/继续编辑入口：仅继承默认或无草稿时（自定义且有草稿时入口收敛到抽屉）。
  const showCustomizeEntry = (mode: string, flowType: string) => mode === 'INHERIT_DEFAULT' || !draftCountOf(flowType);

  // ---- 草稿抽屉 ----

  const drawerVisible = ref(false);
  const drawerFlowType = ref<string | null>(null);

  // 抽屉数据始终从最新列表派生，发布/删除后无需手动同步。
  const drawerDrafts = computed(() => drafts.value.filter((draft) => draft.flowType === drawerFlowType.value));
  const drawerTitle = computed(() => (drawerFlowType.value ? `草稿版本 · ${drawerFlowType.value}` : '草稿版本'));

  const openDraftDrawer = (flowType: string) => {
    drawerFlowType.value = flowType;
    drawerVisible.value = true;
  };

  const handleEditDraft = async (id: SnowflakeId) => {
    // getDraft 每次返回新对象，满足 EditModal/编辑器的引用变化要求。
    currentDraft.value = await getDraft(id);
    draftModalVisible.value = true;
  };

  const handleCustomize = async (flowType: string) => {
    // 「创建自定义草稿」保持直接调用现有 customize API（无初始编排参数，不套 Modal）。
    const existingDraft = draftCountOf(flowType) > 0;
    const draft = await customize(tenantId.value!, flowType);
    Message.success(existingDraft ? '已打开租户自定义草稿，可继续编辑和发布' : '已创建租户自定义草稿，可在当前页面继续编辑和发布');
    await fetchData();
    await handleEditDraft(draft.id);
  };

  const handleDraftSaved = async () => {
    draftModalVisible.value = false;
    currentDraft.value = null;
    await fetchData();
  };

  const handleValidateDraft = async (id: SnowflakeId) => {
    const result = await validateDraft(id);
    if (result.valid) {
      draftValidation.value = { ...draftValidation.value, [String(id)]: 'pass' };
      Message.success('校验通过');
    } else {
      draftValidation.value = { ...draftValidation.value, [String(id)]: 'fail' };
      Message.warning(`校验失败：${result.errors.join('；')}`);
    }
  };

  const handlePublishDraft = async (draft: TenantFlowVersion) => {
    await publishDraft(draft.id, draft.lockVersion);
    Message.success('租户 Flow 发布成功');
    await fetchData();
  };

  const handleDeleteDraft = async (id: SnowflakeId) => {
    await deleteDraft(id);
    const restValidation = { ...draftValidation.value };
    delete restValidation[String(id)];
    draftValidation.value = restValidation;
    Message.success('租户草稿已删除');
    await fetchData();
  };

  const handleRestore = async (flowType: string) => {
    await restoreDefault(tenantId.value!, flowType);
    Message.success('已恢复默认');
    await fetchData();
  };

  // ---- 比较默认：保留现有弹窗对比能力 ----

  const handleDiff = async (flowType: string) => {
    simulatorLoading.value = true;
    try {
      const [diff, resolvedFlow] = await Promise.all([
        diffWithDefault(tenantId.value!, flowType),
        getResolvedGraph(tenantId.value!, flowType),
      ]);
      if (!diff.platformVersion) {
        Message.warning('当前没有可用于比较的平台默认版本');
        return;
      }
      comparisonFlow.value = await getVersionGraph(diff.platformVersion.flowKey, diff.platformVersion.version);
      simulatorFlow.value = resolvedFlow;
      simulatorTopologyQuery.value = tenantId.value ? { tenantId: tenantId.value } : null;
      simulatorTitle.value = `${flowType} · 租户与平台默认对比`;
      simulatorVisible.value = true;
    } catch (_error) {
      Message.error('加载流程对比失败，请稍后重试');
    } finally {
      simulatorLoading.value = false;
    }
  };

  // ---- 查看流程：跳转完整拓扑查看器，不在列表页内嵌画布 ----

  const handleViewFlow = async (flowType: string) => {
    try {
      const graph = await getResolvedGraph(tenantId.value!, flowType);
      // tenantId + flowType 定位租户解析图；缺 tenantId 会退化成平台已发布版本。
      const url = buildTopologyViewerUrl(graph, { tenantId: tenantId.value ?? undefined });
      if (url) window.open(url, '_blank');
    } catch (_error) {
      Message.error('加载流程图失败，请稍后重试');
    }
  };

  const handleSimulatorVisibleChange = (open: boolean) => {
    simulatorVisible.value = open;
    if (!open) {
      simulatorFlow.value = null;
      comparisonFlow.value = null;
      simulatorTitle.value = undefined;
      simulatorTopologyQuery.value = null;
    }
  };
</script>

<style scoped>
  /* 页面特有差异：自定义模式主色 tag（antdv-next Tag 无 primary 预设色）。 */
  .pf-mode-tag {
    color: var(--sp-color-text-brand, var(--sp-primary-6));
    border-color: var(--sp-primary-soft, var(--sp-primary-1));
    background: var(--sp-primary-soft, var(--sp-primary-1));
  }
</style>

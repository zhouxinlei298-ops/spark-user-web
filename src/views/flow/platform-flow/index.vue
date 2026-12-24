<template>
  <div class="pf-console">
    <!-- 页面标题由 page-layout 的卡片头渲染（路由标题），此处只保留引导文案，避免重复标题。 -->
    <header class="pf-page-head">
      <p>每类流程保留一个当前生效版本；草稿通过校验并发布后原子切换当前版本。</p>
    </header>

    <SpASpin :spinning="Boolean(loading)" style="width: 100%">
      <!-- 概览卡片即过滤器：点击按状态过滤表格，不另设筛选按钮。 -->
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
          >共 <b>{{ filteredGroups.length }}</b> 个流程类型</span
        >
        <SpAInputSearch v-model:value="searchText" class="pf-search" placeholder="搜索流程类型 / Flow Key" allow-clear />
      </div>

      <!-- 一行一个 flowType；横向滚动只出现在表格容器内。 -->
      <div class="pf-table-wrap">
        <SpATable :data-source="filteredGroups" :columns="tableColumns" :pagination="false" row-key="flowType" :scroll="{ x: 1110 }">
          <template #bodyCell="{ record, column }">
            <template v-if="column.key === 'flowType'">
              <div class="pf-type-cell">
                <i class="pf-type-cell__icon"><SpIcon name="BranchesOutlined" /></i>
                <div>
                  <b class="pf-type-cell__name">{{ record.flowTypeName }}</b>
                  <span class="pf-mono">{{ record.flowType }}</span>
                </div>
              </div>
            </template>
            <template v-else-if="column.key === 'published'">
              <SpATag v-if="record.published" color="success">已发布 v{{ record.published.version }}</SpATag>
              <SpATag v-else danger>未发布</SpATag>
            </template>
            <template v-else-if="column.key === 'flowKey'">
              <code v-if="record.published" class="pf-mono">{{ record.published.flowKey }}</code>
              <span v-else class="pf-hint">—</span>
            </template>
            <template v-else-if="column.key === 'publishedAt'">
              {{ record.published?.publishedAt || '—' }}
            </template>
            <template v-else-if="column.key === 'drafts'">
              <button v-if="record.drafts.length" class="pf-draft-link" type="button" @click="openDraftDrawer(record as PlatformFlowGroup)">
                {{ record.drafts.length }} 个草稿
              </button>
              <span v-else class="pf-hint">—</span>
            </template>
            <template v-else-if="column.key === 'actions'">
              <SpAButton
                v-if="record.published"
                type="text"
                size="small"
                color="primary"
                variant="text"
                :loading="viewLoading"
                @click="handleViewVersion(record.published)"
              >
                查看流程
              </SpAButton>
              <SpAButton
                v-if="record.published"
                type="text"
                size="small"
                color="primary"
                variant="text"
                @click="handleVersionHistory(record.published.flowKey)"
                >历史</SpAButton
              >
              <SpAButton type="text" size="small" color="primary" variant="text" @click="openCreateModal(record as PlatformFlowGroup)">
                ＋ 创建草稿
              </SpAButton>
            </template>
          </template>
        </SpATable>
      </div>
    </SpASpin>

    <!-- 草稿抽屉：每份草稿一张条目卡。 -->
    <SpADrawer :open="drawerVisible" :size="560" :title="drawerTitle" placement="right" unmount-on-close @close="drawerVisible = false">
      <template v-if="drawerGroup">
        <div v-for="draft in drawerGroup.drafts" :key="String(draft.id)" class="pf-draft-item">
          <header class="pf-draft-item__head">
            <b class="pf-draft-item__version">v{{ draft.version }}</b>
            <SpATag color="processing">{{ draft.statusName }}</SpATag>
            <div class="pf-draft-item__ops">
              <SpAButton type="text" size="small" @click="handleEditDraft(draft)">编辑</SpAButton>
              <SpAButton type="text" size="small" :loading="viewLoading" @click="handleViewDraftGraph(draft)">查看流程</SpAButton>
              <SpAButton type="text" size="small" @click="handleValidate(draft)">校验</SpAButton>
              <!-- 发布 = primary 文字链接；触发时必须走步进验证，不直接执行。 -->
              <SpAButton type="text" size="small" color="primary" variant="text" @click="handlePublish(draft)">发布</SpAButton>
              <SpAPopconfirm
                title="确定删除该草稿？此操作不可恢复。"
                :ok-button-props="DANGER_OK_BUTTON_PROPS"
                ok-text="删除"
                @confirm="handleDeleteDraft(draft)"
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
              <dd>{{ originLabelOf(draft) }}</dd>
            </div>
            <div>
              <dt>更新时间</dt>
              <dd>{{ draft.publishedAt || '—' }}</dd>
            </div>
          </dl>
        </div>
        <div class="pf-tip">草稿独立于当前版本，编辑与校验不影响线上流程；发布原子切换当前版本并要求步进验证。</div>
      </template>
    </SpADrawer>

    <!-- 创建草稿：先选择初始编排，再调 API。 -->
    <SpAModal
      :open="createModalVisible"
      :title="createModalTitle"
      :width="480"
      :confirm-loading="createLoading"
      :ok-button-props="{ color: 'primary', variant: 'solid' }"
      ok-text="创建草稿"
      @ok="confirmCreateDraft"
      @cancel="createModalVisible = false"
    >
      <div class="pf-origin-list" role="radiogroup" aria-label="初始编排">
        <div
          class="pf-origin"
          :class="{ 'is-active': createOrigin === 'copy', 'is-disabled': !createTarget?.publishedVersion }"
          role="radio"
          :aria-checked="createOrigin === 'copy'"
          tabindex="0"
          @click="selectOrigin('copy')"
          @keydown.enter.prevent="selectOrigin('copy')"
          @keydown.space.prevent="selectOrigin('copy')"
        >
          <i class="pf-origin__dot" :class="{ 'is-checked': createOrigin === 'copy' }" />
          <span>
            <b>从当前版本复制{{ createTarget?.publishedVersion ? `（v${createTarget.publishedVersion}）` : '' }}</b>
            <small>继承已发布编排，改动风险最小</small>
          </span>
        </div>
        <div
          class="pf-origin"
          :class="{ 'is-active': createOrigin === 'blank' }"
          role="radio"
          :aria-checked="createOrigin === 'blank'"
          tabindex="0"
          @click="selectOrigin('blank')"
          @keydown.enter.prevent="selectOrigin('blank')"
          @keydown.space.prevent="selectOrigin('blank')"
        >
          <i class="pf-origin__dot" :class="{ 'is-checked': createOrigin === 'blank' }" />
          <span><b>空白草稿</b><small>从零编排任务</small></span>
        </div>
      </div>
      <div class="pf-tip">创建成功后，该类型的「草稿」列出现「1 个草稿」链接；草稿不影响当前生效版本。</div>
    </SpAModal>

    <SpAModal
      :open="draftModalVisible"
      :width="1000"
      :title="`草稿编辑 - ${currentDraft?.flowType || ''}`"
      :footer="false"
      modal-animation-name="none"
      body-class="platform-draft-editor-modal-body"
      :styles="{ body: { maxHeight: 'calc(100vh - 160px)', overflowY: 'auto' } }"
      unmount-on-close
      @open="handleDraftModalOpen"
      @cancel="draftModalVisible = false"
    >
      <PlatformDraftEditor v-if="currentDraft" :draft="currentDraft" @saved="handleDraftSaved" />
    </SpAModal>

    <SpAModal :open="historyVisible" :width="640" title="版本历史" :footer="false" @cancel="historyVisible = false">
      <SpATable :data-source="historyData" :pagination="false" size="small" :columns="historyColumns">
        <template #bodyCell="{ record, column }">
          <template v-if="column.key === 'status'">
            <SpATag :color="statusColor(record.status)">{{ record.statusName }}</SpATag>
          </template>
          <template v-else-if="column.key === 'actions'">
            <SpAButton
              type="text"
              size="small"
              color="primary"
              variant="text"
              :loading="viewLoading"
              @click="handleViewVersion(record as PlatformFlowVersion)"
              >查看流程</SpAButton
            >
            <SpAPopconfirm
              v-if="record.status !== 'PUBLISHED'"
              title="确定退役此版本？"
              :ok-button-props="DANGER_OK_BUTTON_PROPS"
              ok-text="退役"
              @confirm="handleRetire(record as PlatformFlowVersion)"
            >
              <SpAButton type="text" size="small" danger>退役</SpAButton>
            </SpAPopconfirm>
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

<script lang="ts" setup>
  import { message as Message } from 'antdv-next';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';

  import { useLoading } from '@sparkzxl/ui-components';
  import {
    listPlatformFlows,
    createDraft,
    getDraft,
    publishDraft,
    validateDraft,
    deleteDraft,
    getVersionHistory,
    getVersionGraph,
    getDraftGraph,
    retireVersion,
    type PlatformFlowGroup,
    type PlatformFlowVersion,
    type DraftDetail,
    type ValidationResult,
  } from '@/api/platform-flow';
  import { SENSITIVE_OPERATION_SCENES } from '@/api/sensitive-operation';
  import MfaVerifyModal from '@/components/MfaVerifyModal/index.vue';
  import { useMfaAction } from '@/composables/useMfaAction';
  import PlatformDraftEditor from './components/DraftEditor.vue';
  import { buildTopologyViewerUrl } from '../components/flow-simulator/flow-topology-link';

  const mfa = useMfaAction();

  type FilterMode = 'all' | 'published' | 'drafted' | 'unpublished';

  const tableColumns = [
    { title: 'Flow 类型', dataIndex: 'flowType', key: 'flowType', width: 240 },
    { title: '当前版本', key: 'published', width: 140 },
    { title: 'Flow Key', key: 'flowKey', width: 200 },
    { title: '发布时间', key: 'publishedAt', width: 180 },
    { title: '草稿', key: 'drafts', width: 120 },
    { title: '操作', key: 'actions', width: 230, fixed: 'right' },
  ] as any[];

  const historyColumns = [
    { title: '版本', dataIndex: 'version', key: 'version', width: 90 },
    { title: '状态', dataIndex: 'status', key: 'status', width: 110 },
    { title: '发布时间', dataIndex: 'publishedAt', key: 'publishedAt', width: 180 },
    { title: '操作', key: 'actions', width: 160 },
  ] as any[];

  const { loading, setLoading } = useLoading(false);
  const { loading: viewLoading } = useLoading(false);
  const { loading: createLoading, setLoading: setCreateLoading } = useLoading(false);

  const flowGroups = ref<PlatformFlowGroup[]>([]);
  const filterMode = ref<FilterMode>('all');
  const searchText = ref('');

  // 草稿的校验结果 / 初始编排为本次会话的前端本地状态：后端草稿契约没有对应持久化字段。
  const draftValidation = ref<Record<string, 'pass' | 'fail'>>({});
  const draftOrigins = ref<Record<string, 'copy' | 'blank'>>({});

  const fetchData = async () => {
    setLoading(true);
    try {
      flowGroups.value = await listPlatformFlows();
    } finally {
      setLoading(false);
    }
  };
  fetchData();

  const filterTiles = computed<{ key: FilterMode; label: string; tone: string; icon: string; count: number }[]>(() => [
    { key: 'all', label: '全部 Flow 类型', tone: 'primary', icon: 'BranchesOutlined', count: flowGroups.value.length },
    {
      key: 'published',
      label: '已发布',
      tone: 'success',
      icon: 'CheckCircleFilled',
      count: flowGroups.value.filter((g) => g.published).length,
    },
    {
      key: 'drafted',
      label: '有草稿',
      tone: 'warning',
      icon: 'EditOutlined',
      count: flowGroups.value.filter((g) => g.drafts.length).length,
    },
    {
      key: 'unpublished',
      label: '未发布',
      tone: 'danger',
      icon: 'ExclamationCircleFilled',
      count: flowGroups.value.filter((g) => !g.published).length,
    },
  ]);

  const filteredGroups = computed(() => {
    const keyword = searchText.value.trim().toLowerCase();
    return flowGroups.value.filter((group) => {
      if (filterMode.value === 'published' && !group.published) return false;
      if (filterMode.value === 'drafted' && !group.drafts.length) return false;
      if (filterMode.value === 'unpublished' && group.published) return false;
      if (!keyword) return true;
      const flowKey = group.published?.flowKey ?? group.drafts[0]?.flowKey ?? '';
      return [group.flowTypeName, group.flowType, flowKey].some((value) => value.toLowerCase().includes(keyword));
    });
  });

  // ---- 草稿抽屉 ----

  const drawerVisible = ref(false);
  const drawerFlowType = ref<string | null>(null);

  const draftModalVisible = ref(false);
  const currentDraft = ref<DraftDetail | null>(null);
  // 抽屉数据始终从最新列表派生，发布/删除后无需手动同步。
  const drawerGroup = computed(() => flowGroups.value.find((group) => group.flowType === drawerFlowType.value) ?? null);
  const drawerTitle = computed(() =>
    drawerGroup.value ? `草稿版本 · ${drawerGroup.value.flowTypeName}(${drawerGroup.value.flowType})` : '草稿版本',
  );

  const openDraftDrawer = (group: PlatformFlowGroup) => {
    drawerFlowType.value = group.flowType;
    drawerVisible.value = true;
  };

  const originLabelOf = (draft: PlatformFlowVersion) => (draftOrigins.value[String(draft.id)] === 'blank' ? '空白草稿' : '从当前版本复制');

  const handleValidate = async (draft: PlatformFlowVersion) => {
    const result: ValidationResult = await validateDraft(draft.id);
    if (result.valid) {
      draftValidation.value = { ...draftValidation.value, [String(draft.id)]: 'pass' };
      Message.success('校验通过');
    } else {
      draftValidation.value = { ...draftValidation.value, [String(draft.id)]: 'fail' };
      Message.warning(`校验失败: ${result.errors.join('; ')}`);
    }
  };

  const handleEditDraft = async (draft: PlatformFlowVersion) => {
    // getDraft 每次返回新对象，满足 EditModal/编辑器的引用变化要求。
    currentDraft.value = await getDraft(draft.id);
    draftModalVisible.value = true;
  };

  const handleDraftModalOpen = () => {
    const modalBody = document.querySelector<HTMLElement>('.platform-draft-editor-modal-body');
    if (modalBody) modalBody.scrollTop = 0;
  };

  const handleDraftSaved = async () => {
    // 保存后刷新列表；页面不保留任何图状态（查看流程每次新开拓扑查看器），
    // 因此该类型的图缓存随列表刷新自然失效。
    draftModalVisible.value = false;
    await fetchData();
  };

  const handleDeleteDraft = async (draft: PlatformFlowVersion) => {
    await deleteDraft(draft.id);
    const draftId = String(draft.id);
    const restValidation = { ...draftValidation.value };
    delete restValidation[draftId];
    const restOrigins = { ...draftOrigins.value };
    delete restOrigins[draftId];
    draftValidation.value = restValidation;
    draftOrigins.value = restOrigins;
    Message.success('草稿已删除');
    await fetchData();
  };

  const handlePublish = async (draft: PlatformFlowVersion) => {
    // 051 M2：平台默认认证流发布（原子切换当前版本）需步进验证；文字链接入口不直接执行。
    const published = await mfa.runWithMfa<unknown>({
      scene: SENSITIVE_OPERATION_SCENES.PLATFORM_FLOW_PUBLISH,
      operationReference: String(draft.id),
      params: { id: String(draft.id), lockVersion: String(draft.lockVersion) },
      action: () => publishDraft(draft.id, draft.lockVersion),
      onConflict: () => {
        fetchData();
      },
    });
    if (published === undefined) {
      // 弹窗取消/步进失败：不执行成功分支。
      return;
    }
    Message.success('发布成功');
    await fetchData();
  };

  // ---- 创建草稿 ----

  const createModalVisible = ref(false);
  const createTarget = ref<{ flowType: string; flowTypeName: string; publishedVersion: number | null } | null>(null);
  const createOrigin = ref<'copy' | 'blank'>('copy');
  const createModalTitle = computed(() =>
    createTarget.value ? `创建草稿 · ${createTarget.value.flowTypeName}(${createTarget.value.flowType})` : '创建草稿',
  );

  const openCreateModal = (group: PlatformFlowGroup) => {
    createTarget.value = {
      flowType: group.flowType,
      flowTypeName: group.flowTypeName,
      publishedVersion: group.published?.version ?? null,
    };
    // 无已发布版本时没有可复制的编排，默认选空白草稿。
    createOrigin.value = group.published ? 'copy' : 'blank';
    createModalVisible.value = true;
  };

  const selectOrigin = (origin: 'copy' | 'blank') => {
    if (origin === 'copy' && !createTarget.value?.publishedVersion) return;
    createOrigin.value = origin;
  };

  const confirmCreateDraft = async () => {
    if (!createTarget.value) return;
    setCreateLoading(true);
    try {
      const created = await createDraft(createTarget.value.flowType);
      if (created?.id != null) {
        draftOrigins.value = { ...draftOrigins.value, [String(created.id)]: createOrigin.value };
      }
      Message.success('草稿已创建');
      createModalVisible.value = false;
      await fetchData();
    } finally {
      setCreateLoading(false);
    }
  };

  // ---- 版本历史 ----

  const historyVisible = ref(false);
  const historyData = ref<PlatformFlowVersion[]>([]);

  const handleVersionHistory = async (flowKey: string) => {
    try {
      historyData.value = await getVersionHistory(flowKey);
      historyVisible.value = true;
    } catch (_error) {
      Message.error('加载版本历史失败，请稍后重试');
    }
  };

  const handleRetire = async (record: PlatformFlowVersion) => {
    // 051 M2：平台认证流版本退役需步进验证。
    const retired = await mfa.runWithMfa<boolean>({
      scene: SENSITIVE_OPERATION_SCENES.PLATFORM_FLOW_RETIRE,
      operationReference: record.flowKey,
      params: { flowKey: record.flowKey, version: String(record.version) },
      action: () => retireVersion(record.flowKey, record.version),
      onConflict: () => {
        fetchData();
      },
    });
    if (retired === undefined) {
      return;
    }
    Message.success('已退役');
    historyVisible.value = false;
    await fetchData();
  };

  // ---- 查看流程：跳转完整拓扑查看器，不在列表页内嵌画布 ----

  const handleViewVersion = async (record: PlatformFlowVersion) => {
    try {
      const graph = await getVersionGraph(record.flowKey, record.version);
      const url = buildTopologyViewerUrl(graph, null);
      if (url) window.open(url, '_blank');
    } catch (_error) {
      Message.error('加载流程图失败，请稍后重试');
    }
  };

  // 草稿视图带 draftId（雪花号必须字符串透传）。
  const handleViewDraftGraph = async (draft: PlatformFlowVersion) => {
    try {
      const graph = await getDraftGraph(draft.id);
      const url = buildTopologyViewerUrl(graph, { draftId: String(draft.id) });
      if (url) window.open(url, '_blank');
    } catch (_error) {
      Message.error('加载流程图失败，请稍后重试');
    }
  };

  const statusColor = (status: string) => {
    if (status === 'PUBLISHED') return 'success';
    if (status === 'DRAFT') return 'blue';
    return 'default';
  };
</script>

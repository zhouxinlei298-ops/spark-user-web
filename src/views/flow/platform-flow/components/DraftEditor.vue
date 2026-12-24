<template>
  <SpAForm :model="formState" layout="vertical">
    <SpAFormItem label="展示名称">
      <SpAInput v-model:value="formState.displayName" placeholder="输入展示名称" />
    </SpAFormItem>
    <SpAFormItem label="描述">
      <SpATextarea v-model:value="formState.description" placeholder="输入描述" :auto-size="{ minRows: 2 }" />
    </SpAFormItem>

    <SpADivider title-placement="left">图编辑画布</SpADivider>
    <SpAlert
      class="execution-tip"
      type="info"
      :show-icon="true"
      title="每个可配置节点使用稳定
      flowNodeKey。任务顺序由开发者声明的固定依赖自动编译；业务人员只配置任务集合、执行要求和条件，画布中的边为只读展示。"
    />
    <div class="draft-canvas-workbench">
      <section class="draft-canvas-region" aria-label="草稿 Flow 图编辑画布">
        <div class="draft-canvas-toolbar">
          <span>点击节点查看属性；节点顺序由固定依赖决定，系统必要节点不可删除。</span>
          <SpASpace>
            <SpAButton size="small" @click="centerCanvas">居中</SpAButton>
          </SpASpace>
        </div>
        <div ref="canvasRef" class="draft-canvas">
          <div ref="graphContainerRef" class="draft-canvas-graph" />
        </div>
      </section>
      <aside class="property-inspector" aria-label="节点属性面板">
        <div class="property-inspector-title">节点属性</div>
        <SpAEmpty v-if="!selectedExecution" description="选择画布节点查看详情" />
        <SpADescriptions v-else :column="1" bordered size="small" class="property-panel">
          <SpADescriptionsItem label="任务标识">{{
            selectedExecution.taskDisplayName || selectedExecution.taskId || '未选择'
          }}</SpADescriptionsItem>
          <SpADescriptionsItem label="任务类型">{{ roleLabelOf(selectedExecution) }}</SpADescriptionsItem>
          <SpADescriptionsItem label="稳定节点键"
            ><code>{{ selectedExecution.flowNodeKey }}</code></SpADescriptionsItem
          >
          <SpADescriptionsItem label="交互类型">{{ selectedExecution.interactionType || '无' }}</SpADescriptionsItem>
          <SpADescriptionsItem label="执行要求">{{ selectedExecution.requirement }}</SpADescriptionsItem>
          <SpADescriptionsItem v-if="selectedExecution.declaredOutcomes?.length" label="声明的 outcome">
            <SpATag v-for="outcome in selectedExecution.declaredOutcomes" :key="outcome">{{ outcome }}</SpATag>
          </SpADescriptionsItem>
          <SpADescriptionsItem v-if="selectedExecution.declaredEvaluatorIds?.length" label="允许的评估器">
            <SpATag v-for="evaluator in selectedExecution.declaredEvaluatorIds" :key="evaluator">{{ evaluator }}</SpATag>
          </SpADescriptionsItem>
        </SpADescriptions>
      </aside>
    </div>
    <SpADivider title-placement="left">任务编排</SpADivider>
    <SpATable
      :data-source="graphState.executions"
      :pagination="false"
      :scroll="{ x: 860 }"
      :custom-row="executionRow"
      row-key="flowNodeKey"
      size="small"
      class="execution-table"
      :columns="migratedTableColumns5"
    >
      <template #bodyCell="{ record, column }">
        <template v-if="column.key === 'column_1_1'">
          <SpASelect
            v-model:value="record.taskId"
            :disabled="record.systemRequired"
            show-search
            placeholder="请选择已注册任务"
            :options="taskSelectOptions"
            @change="handleTaskChange(record as any)"
          />
        </template>
        <template v-if="column.key === 'column_2_2'">
          <SpASelect
            v-model:value="record.requirement"
            :disabled="record.systemRequired || isGroupedMember(record.flowNodeKey)"
            placeholder="请选择执行要求"
            :options="REQUIREMENT_OPTIONS"
          />
        </template>
        <template v-if="column.key === 'column_3_3'">
          <SpASelect
            v-model:value="record.conditionEvaluatorId"
            :disabled="record.requirement !== 'CONDITIONAL' || !record.taskId || isGroupedMember(record.flowNodeKey)"
            allow-clear
            show-search
            placeholder="仅显示该任务兼容的评估器"
            :options="conditionEvaluatorSelectOptions(record as FlowDraftGraphExecution)"
          />
        </template>
        <template v-if="column.key === 'column_4_4'">
          <SpASpace size="small">
            <SpATooltip v-if="record.systemRequired" title="系统必要节点，不可编辑"
              ><SpAButton type="text" size="small" disabled>固定</SpAButton></SpATooltip
            >
            <template v-else>
              <SpAButton type="text" danger size="small" @click="removeExecution(record.flowNodeKey)">删除</SpAButton>
            </template>
          </SpASpace>
        </template>
      </template>
    </SpATable>
    <SpAButton type="dashed" block class="add-execution-button" @click="openQuickAddNode">添加任务</SpAButton>

    <SpADivider title-placement="left">组编排（FlowGroup / SUBFLOW）</SpADivider>
    <SpAlert
      class="execution-tip"
      type="info"
      :show-icon="true"
      title="组级条件只评估一次，条件为假时整组跳过；组内成员按列表顺序执行，ALTERNATIVE 组内首个成功即跳过其余成员。已加入组的任务不再使用任务级条件，避免同一次判定被执行两次。"
    />
    <SpATable
      :data-source="graphState.groups"
      :pagination="false"
      :scroll="{ x: 1080 }"
      row-key="groupKey"
      size="small"
      class="execution-table"
      :columns="migratedTableColumns11"
    >
      <template #bodyCell="{ record, column }">
        <template v-if="column.key === 'column_6_1'">
          <SpASelect v-model:value="record.type" placeholder="请选择组类型" :options="GROUP_TYPE_OPTIONS" />
        </template>
        <template v-if="column.key === 'column_7_2'">
          <SpASelect
            v-model:value="record.requirement"
            placeholder="请选择组级要求"
            :options="GROUP_REQUIREMENT_OPTIONS"
            @change="handleGroupRequirementChange(record as any)"
          />
        </template>
        <template v-if="column.key === 'column_8_3'">
          <SpASelect
            v-model:value="record.conditionEvaluatorId"
            :disabled="record.requirement !== 'CONDITIONAL'"
            allow-clear
            show-search
            placeholder="仅条件组需要"
            :options="groupEvaluatorSelectOptions"
          />
        </template>
        <template v-if="column.key === 'column_9_4'">
          <div v-for="(member, index) in record.memberFlowNodeKeys" :key="member" class="group-member-row">
            <code>{{ member }}</code>
            <SpASpace size="small">
              <SpAButton size="small" :disabled="index === 0" @click="moveGroupMember(record as any, index, -1)">↑</SpAButton>
              <SpAButton
                size="small"
                :disabled="index === record.memberFlowNodeKeys.length - 1"
                @click="moveGroupMember(record as any, index, 1)"
                >↓</SpAButton
              >
              <SpAButton size="small" danger @click="removeGroupMember(record as any, index)">移除</SpAButton>
            </SpASpace>
          </div>
          <SpASelect
            :model-value="undefined"
            size="small"
            placeholder="添加成员"
            :disabled="availableMembers(record as any).length === 0"
            :options="availableMembers(record as any)"
            @change="(value: unknown) => addGroupMember(record as any, value)"
          />
        </template>
        <template v-if="column.key === 'column_10_5'">
          <SpAButton type="text" danger size="small" @click="removeGroup(record.groupKey)">删除</SpAButton>
        </template>
      </template>
    </SpATable>
    <SpAButton type="dashed" block class="add-execution-button" @click="addGroup">新建组</SpAButton>

    <div class="draft-editor-actions">
      <SpAButton type="primary" :loading="savingLoading" @click="handleSave">原子保存图</SpAButton>
    </div>
  </SpAForm>

  <SpAModal :open="quickAddNodeVisible" title="添加任务" :footer="false" @cancel="quickAddNodeVisible = false">
    <SpAForm :model="quickAddNodeForm" layout="vertical">
      <SpAFormItem label="任务" required>
        <SpASelect
          v-model:value="quickAddNodeForm.taskId"
          show-search
          placeholder="请选择已注册任务"
          :options="taskSelectOptions"
          @change="handleQuickTaskChange"
        />
      </SpAFormItem>
      <SpAFormItem label="执行要求">
        <SpASelect v-model:value="quickAddNodeForm.requirement" :options="REQUIREMENT_OPTIONS" @change="handleQuickRequirementChange" />
      </SpAFormItem>
      <SpAFormItem v-if="quickAddNodeForm.requirement === 'CONDITIONAL'" label="条件评估器">
        <SpASelect
          v-model:value="quickAddNodeForm.conditionEvaluatorId"
          allow-clear
          show-search
          placeholder="请选择兼容的评估器"
          :options="quickEvaluatorSelectOptions"
        />
      </SpAFormItem>
    </SpAForm>
    <div class="quick-add-node-actions">
      <SpAButton @click="quickAddNodeVisible = false">取消</SpAButton>
      <SpAButton type="primary" @click="confirmQuickAddNode">添加节点</SpAButton>
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { Graph } from '@antv/x6';
  import { message as Message, theme } from 'antdv-next';
  import { useLoading } from '@sparkzxl/ui-components';
  import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
  import {
    listConditionEvaluators,
    listFlowTasks,
    updateDraftGraph as updatePlatformDraftGraph,
    type ConditionEvaluatorOption,
    type DraftDetail,
    type FlowDraftGraphExecution,
    type FlowGroup,
    type FlowTaskOption,
  } from '@/api/platform-flow';
  import { updateDraftGraph as updateTenantDraftGraph, type TenantDraftDetail } from '@/api/tenant-flow';
  import { useAppStore } from '@/store';
  import { newFlowNodeKey, toDraftCanvasCells, toDraftGraphState, toDraftGraphUpdate, type DraftGraphState } from './draft-graph';
  import { appendGroupMember, moveGroupMemberBy, removeGroupMemberAt, selectableGroupMembers } from './draft-graph';

  const migratedTableColumns11 = [
    {
      title: '组键',
      width: 170,
      key: 'column_5_1',
    },
    {
      title: '类型',
      width: 150,
      key: 'column_6_1',
    },
    {
      title: '组级要求',
      width: 170,
      key: 'column_7_2',
    },
    {
      title: '组级条件',
      width: 240,
      key: 'column_8_3',
    },
    {
      title: '成员与顺序',
      width: 350,
      key: 'column_9_4',
    },
    {
      title: '操作',
      width: 90,
      align: 'center',
      key: 'column_10_5',
    },
  ] as any[];
  const migratedTableColumns5 = [
    {
      title: '稳定节点键',
      width: 180,
      key: 'column_0_1',
    },
    {
      title: '任务标识',
      width: 210,
      key: 'column_1_1',
    },
    {
      title: '执行要求',
      width: 145,
      key: 'column_2_2',
    },
    {
      title: '条件评估器',
      width: 245,
      key: 'column_3_3',
    },
    {
      title: '操作',
      width: 160,
      align: 'center',
      key: 'column_4_4',
    },
  ] as any[];
  type TableData = Record<string, any>;

  type DraftEditorDraft = DraftDetail | TenantDraftDetail;
  const props = withDefaults(defineProps<{ draft: DraftEditorDraft; scope?: 'platform' | 'tenant' }>(), { scope: 'platform' });
  const emit = defineEmits<{ saved: [] }>();
  const { loading: saving, setLoading } = useLoading(false);
  const savingLoading = computed(() => Boolean(saving.value));
  const saveDraftGraph = props.scope === 'tenant' ? updateTenantDraftGraph : updatePlatformDraftGraph;

  const formState = reactive({ displayName: props.draft.displayName || '', description: props.draft.description || '' });
  const graphState = reactive<DraftGraphState>(toDraftGraphState(props.draft));
  const registeredTaskOptions = ref<FlowTaskOption[]>([]);
  const evaluatorOptionsByTask = reactive<Record<string, ConditionEvaluatorOption[]>>({});
  const canvasRef = ref<HTMLElement>();
  const graphContainerRef = ref<HTMLElement>();
  const selectedFlowNodeKey = ref<string>();
  const selectedExecution = computed(() => graphState.executions.find((e) => e.flowNodeKey === selectedFlowNodeKey.value));
  const quickAddNodeVisible = ref(false);
  const quickAddNodeForm = reactive({
    taskId: '',
    requirement: 'REQUIRED',
    conditionEvaluatorId: undefined as string | undefined,
  });

  let canvas: Graph | undefined;
  let canvasResizeObserver: ResizeObserver | undefined;
  let canvasRenderFrame: number | undefined;
  let canvasCreateFrame: number | undefined;

  const appStore = useAppStore();

  /**
   * 画布配色跟随应用主题。
   *
   * <p>X6 节点/边是直接写 SVG 属性，吃不到 CSS 变量，只能按主题给出具体色值；
   * 品牌强调色（选中蓝、协议橙）两套主题通用，仅中性底色/文字/连线随主题切换。</p>
   *
   * <p>选中态的品牌色不写死：直接取 --sp-* 契约变量（AntDV 侧由 antdvThemeFromContract 适配），
   * 换品牌色时画布自动跟随。</p>
   */
  const { token: themeToken } = theme.useToken();
  const canvasPalette = computed(() =>
    appStore.theme === 'dark'
      ? {
          background: '#1a1a1e',
          grid: '#333338',
          nodeFill: '#232326',
          systemNodeFill: '#3a2c1e',
          nodeLabel: '#e8e8ea',
          edge: '#8a9099',
          edgeLabel: '#a9aeb8',
          portFill: '#232326',
          selectedStroke: themeToken.value.colorPrimary,
        }
      : {
          background: '#f7f8fa',
          grid: '#d9e2f0',
          nodeFill: '#ffffff',
          systemNodeFill: '#fff7e6',
          nodeLabel: '#1d2129',
          edge: '#3d4a5c',
          edgeLabel: '#4e5969',
          portFill: '#ffffff',
          selectedStroke: themeToken.value.colorPrimary,
        },
  );

  const REQUIREMENT_OPTIONS = [
    { value: 'REQUIRED', label: '必须执行' },
    { value: 'CONDITIONAL', label: '条件执行' },
    { value: 'ALTERNATIVE', label: '备选执行' },
    { value: 'OPTIONAL', label: '可选执行' },
  ];
  // 组级语义：GROUP 用于互斥备选，SUBFLOW 用于顺序子流程；条件只挂在组上。
  const GROUP_TYPE_OPTIONS = [
    { value: 'GROUP', label: 'GROUP（备选组）' },
    { value: 'SUBFLOW', label: 'SUBFLOW（子流程）' },
  ];
  const GROUP_REQUIREMENT_OPTIONS = [
    { value: 'REQUIRED', label: '必须执行' },
    { value: 'ALTERNATIVE', label: '备选其一' },
    { value: 'CONDITIONAL', label: '条件执行' },
  ];
  const groupEvaluatorOptions = ref<ConditionEvaluatorOption[]>([]);
  /** 已属于任一组的执行键；这些节点的任务级条件不再生效。 */
  const groupedFlowNodeKeys = computed(() => new Set(graphState.groups.flatMap((group) => group.memberFlowNodeKeys || [])));
  /** 已加入组的任务由组级语义驱动，不允许再配置任务级执行要求与条件。 */
  const isGroupedMember = (flowNodeKey: string) => groupedFlowNodeKeys.value.has(flowNodeKey);

  const loadGroupEvaluators = async () => {
    try {
      // 组级条件与具体任务无关，按 FlowType 取全部兼容评估器
      groupEvaluatorOptions.value = await listConditionEvaluators(props.draft.flowType);
    } catch {
      groupEvaluatorOptions.value = [];
    }
  };

  const addGroup = () => {
    const sequence = graphState.groups.length + 1;
    graphState.groups.push({
      groupKey: `group-${Date.now().toString(36)}-${sequence}`,
      type: 'SUBFLOW',
      requirement: 'REQUIRED',
      memberFlowNodeKeys: [],
    });
  };

  const removeGroup = (groupKey: string) => {
    const index = graphState.groups.findIndex((group) => group.groupKey === groupKey);
    if (index >= 0) {
      graphState.groups.splice(index, 1);
    }
  };

  const handleGroupRequirementChange = (group: FlowGroup) => {
    if (group.requirement !== 'CONDITIONAL') {
      group.conditionEvaluatorId = undefined;
    }
  };

  /** 可加入该组的成员：排除已被任何组占用的节点，避免同节点跨组。 */
  const availableMembers = (group: FlowGroup) => {
    return selectableGroupMembers(graphState, group.groupKey)
      .map((flowNodeKey) => graphState.executions.find((execution) => execution.flowNodeKey === flowNodeKey))
      .filter((execution): execution is FlowDraftGraphExecution => !!execution)
      .map((execution) => ({
        value: execution.flowNodeKey,
        label: `${execution.taskDisplayName || execution.taskId}（${execution.flowNodeKey}）`,
      }));
  };

  const addGroupMember = (group: FlowGroup, value: unknown) => {
    const flowNodeKey = typeof value === 'string' ? value : '';
    if (!flowNodeKey) return;
    group.memberFlowNodeKeys = appendGroupMember(group.memberFlowNodeKeys, flowNodeKey);
    // 组内成员由组级条件驱动，任务级条件必须清空，避免判定两次
    const execution = graphState.executions.find((candidate) => candidate.flowNodeKey === flowNodeKey);
    if (execution) {
      execution.conditionEvaluatorId = undefined;
    }
  };

  const removeGroupMember = (group: FlowGroup, index: number) => {
    group.memberFlowNodeKeys = removeGroupMemberAt(group.memberFlowNodeKeys, index);
  };

  const moveGroupMember = (group: FlowGroup, index: number, offset: number) => {
    group.memberFlowNodeKeys = moveGroupMemberBy(group.memberFlowNodeKeys, index, offset);
  };
  const taskOptions = computed<FlowTaskOption[]>(() => {
    const options = [...registeredTaskOptions.value];
    graphState.executions.forEach((execution) => {
      if (execution.taskId && !options.some((option) => option.id === execution.taskId))
        options.push({ id: execution.taskId, displayName: execution.taskDisplayName || execution.taskId, role: 'ORCHESTRATION' });
    });
    return options;
  });
  const quickEvaluatorOptions = computed(() => evaluatorOptionsByTask[quickAddNodeForm.taskId] || []);
  const request = () => toDraftGraphUpdate(props.draft, graphState, formState.displayName, formState.description);
  const conditionEvaluatorOptions = (execution: FlowDraftGraphExecution) => evaluatorOptionsByTask[execution.taskId] || [];

  // Select 必须走 options 数据驱动：antdv-next 下子节点式 option 不产生选项。
  const toEvaluatorSelectOptions = (list: ConditionEvaluatorOption[]) =>
    list.map((option) => ({ value: option.id, label: `${option.displayName}（${option.id}）` }));
  const toTaskSelectOptions = (list: FlowTaskOption[]) =>
    list.map((option) => ({ value: option.id, label: `${option.displayName}（${option.id}）` }));
  const taskSelectOptions = computed(() => toTaskSelectOptions(taskOptions.value));
  const groupEvaluatorSelectOptions = computed(() => toEvaluatorSelectOptions(groupEvaluatorOptions.value));
  const quickEvaluatorSelectOptions = computed(() => toEvaluatorSelectOptions(quickEvaluatorOptions.value));
  const conditionEvaluatorSelectOptions = (execution: FlowDraftGraphExecution) =>
    toEvaluatorSelectOptions(conditionEvaluatorOptions(execution));

  const executionRowClass = (record: TableData) =>
    record.flowNodeKey === selectedFlowNodeKey.value ? 'draft-execution-row--selected' : '';
  const handleExecutionRowClick = (record: TableData) => {
    const flowNodeKey = record.flowNodeKey as string | undefined;
    if (flowNodeKey) selectedFlowNodeKey.value = flowNodeKey;
  };
  const executionRow = (record: TableData) => ({
    class: executionRowClass(record),
    onClick: () => handleExecutionRowClick(record),
  });
  const loadEvaluators = async (taskId: string) => {
    if (!taskId || evaluatorOptionsByTask[taskId]) return;
    evaluatorOptionsByTask[taskId] = await listConditionEvaluators(props.draft.flowType, taskId);
  };
  const handleTaskChange = async (execution: FlowDraftGraphExecution) => {
    execution.conditionEvaluatorId = undefined;
    await loadEvaluators(execution.taskId);
  };

  const openQuickAddNode = () => {
    Object.assign(quickAddNodeForm, {
      taskId: '',
      requirement: 'REQUIRED',
      conditionEvaluatorId: undefined,
    });
    quickAddNodeVisible.value = true;
  };
  const handleQuickTaskChange = async () => {
    quickAddNodeForm.conditionEvaluatorId = undefined;
    await loadEvaluators(quickAddNodeForm.taskId);
  };
  const handleQuickRequirementChange = async () => {
    if (quickAddNodeForm.requirement !== 'CONDITIONAL') {
      quickAddNodeForm.conditionEvaluatorId = undefined;
      return;
    }
    await loadEvaluators(quickAddNodeForm.taskId);
  };
  const confirmQuickAddNode = async () => {
    if (!quickAddNodeForm.taskId) {
      Message.warning('请选择任务');
      return;
    }
    const task = taskOptions.value.find((option) => option.id === quickAddNodeForm.taskId);
    const flowNodeKey = newFlowNodeKey();
    const newNode = {
      flowNodeKey,
      taskId: quickAddNodeForm.taskId,
      taskDisplayName: task?.displayName,
      requirement: quickAddNodeForm.requirement,
      conditionEvaluatorId: quickAddNodeForm.requirement === 'CONDITIONAL' ? quickAddNodeForm.conditionEvaluatorId : undefined,
    };
    graphState.executions.push(newNode);
    quickAddNodeVisible.value = false;
  };
  const removeExecution = async (flowNodeKey: string) => {
    const idx = graphState.executions.findIndex((e) => e.flowNodeKey === flowNodeKey);
    if (idx >= 0) {
      graphState.executions.splice(idx, 1);
    }
  };
  const roleLabelOf = (execution: FlowDraftGraphExecution): string => {
    if (execution.systemRequired) return '协议入口';
    const option = taskOptions.value.find((opt) => opt.id === execution.taskId);
    if (option?.role === 'INTERACTION') return '用户交互';
    if (option?.role === 'ENDPOINT_ENTRY') return '协议入口';
    return '普通编排任务';
  };

  const nodeAttrs = (flowNodeKey: string, systemRequired: boolean) => {
    const selected = selectedFlowNodeKey.value === flowNodeKey;
    const palette = canvasPalette.value;
    let stroke = '#5b8ff9';
    if (systemRequired) stroke = '#f77234';
    if (selected) stroke = palette.selectedStroke;
    return {
      body: {
        fill: systemRequired ? palette.systemNodeFill : palette.nodeFill,
        stroke,
        strokeWidth: selected ? 3 : 1.5,
        rx: 8,
        ry: 8,
      },
      label: { fill: palette.nodeLabel, fontSize: 13, fontWeight: 600 },
    };
  };
  const renderCanvas = () => {
    canvasRenderFrame = undefined;
    if (!canvas) return;
    const cells = toDraftCanvasCells(graphState);
    canvas.resetCells([]);
    cells.nodes.forEach((node) => {
      canvas?.addNode({
        id: node.id,
        shape: 'rect',
        x: node.x,
        y: node.y,
        width: 174,
        height: 62,
        label: node.systemRequired ? `${node.label}（固定）` : node.label,
        attrs: nodeAttrs(node.id, node.systemRequired),
        ports: {
          groups: {
            in: {
              position: 'left',
              attrs: { circle: { r: 4, magnet: true, stroke: '#5b8ff9', fill: canvasPalette.value.portFill } },
            },
            out: {
              position: 'right',
              attrs: { circle: { r: 4, magnet: true, stroke: '#5b8ff9', fill: canvasPalette.value.portFill } },
            },
          },
          items: [
            { id: 'in', group: 'in' },
            { id: 'out', group: 'out' },
          ],
        },
      });
    });
    cells.edges.forEach((edge) => {
      canvas?.addEdge({
        id: edge.id,
        source: { cell: edge.sourceFlowNodeKey, port: 'out' },
        target: { cell: edge.targetFlowNodeKey, port: 'in' },
        attrs: {
          line: {
            stroke: canvasPalette.value.edge,
            strokeWidth: 2,
            strokeLinecap: 'round',
            targetMarker: {
              name: 'block',
              width: 12,
              height: 10,
              fill: canvasPalette.value.edge,
              stroke: canvasPalette.value.edge,
            },
          },
        },
        labels: [{ position: 0.5, attrs: { label: { text: edge.label, fill: canvasPalette.value.edgeLabel, fontSize: 11 } } }],
      });
    });
  };
  const scheduleCanvasRender = () => {
    if (canvasRenderFrame != null) return;
    canvasRenderFrame = window.requestAnimationFrame(renderCanvas);
  };
  const resizeCanvas = () => {
    if (!canvas || !canvasRef.value) return;
    const { clientWidth: width, clientHeight: height } = canvasRef.value;
    // Modal 布局切换期间 ResizeObserver 可能短暂报告 0×0；不能据此清空 X6 画布。
    if (width <= 0 || height <= 0) return;
    canvas.resize(width, height);
  };
  const centerCanvas = () => {
    canvas?.zoomToFit({ padding: 32, maxScale: 1 });
    canvas?.centerContent();
  };
  const createCanvas = () => {
    canvasCreateFrame = undefined;
    if (!canvasRef.value || !graphContainerRef.value || canvas) return;
    const { clientWidth: width, clientHeight: height } = canvasRef.value;
    if (width <= 0 || height <= 0) {
      canvasCreateFrame = window.requestAnimationFrame(createCanvas);
      return;
    }
    graphContainerRef.value.replaceChildren();
    canvas = new Graph({
      container: graphContainerRef.value,
      width,
      height,
      background: { color: canvasPalette.value.background },
      grid: { visible: true, type: 'dot', args: { color: canvasPalette.value.grid, thickness: 1 } },
      panning: true,
      mousewheel: { enabled: true, modifiers: ['ctrl', 'meta'] },
      connecting: { allowBlank: false, allowLoop: false, allowNode: false, allowMulti: false, highlight: true },
      interacting: { nodeMovable: false, edgeMovable: false },
    });
    const currentCanvas = canvas;
    currentCanvas.on('node:click', ({ node }) => {
      selectedFlowNodeKey.value = node.id;
    });
    canvasResizeObserver = new ResizeObserver(resizeCanvas);
    canvasResizeObserver.observe(canvasRef.value);
    renderCanvas();
    nextTick(centerCanvas);
  };
  const disposeCanvas = () => {
    if (canvasRenderFrame != null) window.cancelAnimationFrame(canvasRenderFrame);
    if (canvasCreateFrame != null) window.cancelAnimationFrame(canvasCreateFrame);
    canvasRenderFrame = undefined;
    canvasCreateFrame = undefined;
    canvasResizeObserver?.disconnect();
    canvasResizeObserver = undefined;
    canvas?.dispose();
    canvas = undefined;
    graphContainerRef.value?.replaceChildren();
  };
  onMounted(() => {
    createCanvas();
    (async () => {
      registeredTaskOptions.value = await listFlowTasks(props.draft.flowType);
      await Promise.all(graphState.executions.map((execution) => loadEvaluators(execution.taskId)));
      await loadGroupEvaluators();
    })();
  });
  onUnmounted(disposeCanvas);
  watch(graphState, scheduleCanvasRender, { deep: true });
  watch(selectedFlowNodeKey, scheduleCanvasRender);
  // 主题切换后画布背景/网格与已渲染的 SVG 配色都需要整体重建；画布生命周期本就跟随弹窗，重建成本可接受。
  watch(
    () => appStore.theme,
    () => {
      if (!canvas) return;
      disposeCanvas();
      createCanvas();
    },
  );
  const handleSave = async () => {
    setLoading(true);
    try {
      await saveDraftGraph(props.draft.id, request());
      Message.success('图已原子保存');
      emit('saved');
    } finally {
      setLoading(false);
    }
  };
</script>

<style scoped>
  .draft-canvas-workbench {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 300px;
    gap: 12px;
    align-items: stretch;
  }
  .draft-canvas-region {
    min-width: 0;
  }
  .draft-canvas {
    min-height: 360px;
    width: 100%;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 6px;
    overflow: hidden;
  }
  .draft-canvas-graph {
    height: 360px;
    width: 100%;
  }
  .property-inspector {
    display: flex;
    min-width: 0;
    min-height: 360px;
    flex-direction: column;
    padding: 12px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 6px;
    background: var(--sp-color-fill-subtle);
  }
  .property-inspector-title {
    margin-bottom: 12px;
    color: var(--sp-color-text-primary);
    font-size: 14px;
    font-weight: 600;
  }
  .draft-canvas-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 8px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }
  .execution-tip {
    margin-bottom: 8px;
  }
  .add-execution-button {
    margin-top: 12px;
  }
  .property-panel {
    margin-bottom: 0;
  }
  :deep(.execution-table .draft-execution-row--selected > td) {
    background: rgb(var(--sp-primary-rgb-1));
  }
  :deep(.execution-table .draft-execution-row--selected:hover > td) {
    background: rgb(var(--sp-primary-rgb-2));
  }
  .draft-editor-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
  }
  .quick-add-node-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 24px;
  }
  .group-member-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 2px 0;
  }
  @media (max-width: 1120px) {
    .draft-canvas-workbench {
      grid-template-columns: minmax(0, 1fr);
    }
    .property-inspector {
      min-height: auto;
    }
  }
</style>

<template>
  <div class="flow-graph">
    <div ref="canvasRef" class="flow-graph__canvas" aria-label="Flow 流程画布" />
    <div ref="miniMapRef" class="flow-graph__minimap" aria-label="流程缩略图" />
    <div class="flow-graph__zoom-actions">
      <SpAButton size="small" aria-label="放大流程图" @click="zoomIn">+</SpAButton>
      <SpAButton size="small" aria-label="居中流程图" @click="centerContent">居中</SpAButton>
      <SpAButton size="small" aria-label="缩小流程图" @click="zoomOut">−</SpAButton>
    </div>
    <div v-if="diagnostics.length" class="flow-graph__diagnostics">
      <strong>流程数据不完整</strong>
      <span v-for="diagnostic in diagnostics" :key="diagnostic">{{ diagnostic }}</span>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { Graph, MiniMap, Shape } from '@antv/x6';
  import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
  import { edgeLabel, edgeLabelOffset } from './flow-edge-meta';
  import { GATEWAY_BRANCH_MATCHED, GATEWAY_BRANCH_UNMATCHED } from './gateway-branch';
  import {
    computeMainPath,
    FLOW_LANE_GAP,
    FLOW_LANE_HEIGHT,
    FLOW_LANE_TOP,
    pruneUnconnectedVirtualNodes,
    toRenderableFlowGraph,
    toX6Cells,
    validateGraph,
  } from './graph-adapter';
  import { getFlowTypeScene } from './flow-type-scenes';
  import type { FlowEdge, FlowEdgeOutcome, FlowGraph as FlowGraphData, FlowNode, FlowNodeKind } from './types';

  const props = defineProps<{
    flow: FlowGraphData;
    selectedNodeId?: string;
    directPath?: boolean;
  }>();

  const emit = defineEmits<{
    (event: 'selectNode', nodeId: string): void;
  }>();

  const canvasRef = ref<HTMLElement>();
  const miniMapRef = ref<HTMLElement>();
  const diagnostics = computed(() =>
    Array.from(
      new Set([
        ...(props.flow.diagnostics || []),
        ...validateGraph(props.flow),
        ...(props.flow.valid === false ? ['服务端标记当前 Flow 图不可用'] : []),
      ]),
    ),
  );

  /**
   * 只读画布渲染的是投影后的图：条件任务前插入条件网关，并补出
   * `MATCHED/UNMATCHED`（满足/不满足）虚拟分支（见 gateway-branch.ts，仅渲染层）；
   * 无连线的虚拟组锚点不渲染。
   * 主路径因此也必须基于同一张投影图计算，否则会丢掉被改写目标的入边高亮。
   */
  const renderableFlow = computed(() => pruneUnconnectedVirtualNodes(toRenderableFlowGraph(props.flow)));

  const mainPath = computed(() => computeMainPath(renderableFlow.value));

  let graph: Graph | undefined;
  let resizeObserver: ResizeObserver | undefined;
  let createFrame: number | undefined;
  let layoutFrame: number | undefined;

  const edgeColor: Record<FlowEdgeOutcome, string> = {
    SUCCESS: '#334155',
    REJECTED: '#d97706',
    ERROR: '#dc2626',
    SKIPPED: '#94a3b8',
    [GATEWAY_BRANCH_MATCHED]: '#2563eb',
    [GATEWAY_BRANCH_UNMATCHED]: '#94a3b8',
  };

  const viewportPadding = 36;
  let layoutBounds = { x: 12, y: FLOW_LANE_TOP, width: 840, height: FLOW_LANE_HEIGHT };

  // ── 节点主题色 ──────────────────────────────────
  const kindTheme: Record<FlowNodeKind, { fill: string; stroke: string; accent: string }> = {
    TASK: { fill: '#ffffff', stroke: '#4a90e2', accent: '#4a90e2' },
    CONDITION_GATEWAY: { fill: '#fffbeb', stroke: '#d79618', accent: '#d79618' },
    BROWSER_PAGE: { fill: '#eff6ff', stroke: '#1686c8', accent: '#2563eb' },
    REDIRECT: { fill: '#f5f3ff', stroke: '#7c52db', accent: '#7c52db' },
    TERMINAL: { fill: '#ecfdf5', stroke: '#24a162', accent: '#24a162' },
  };

  const kindLabel: Record<FlowNodeKind, string> = {
    TASK: '任务',
    CONDITION_GATEWAY: '条件',
    BROWSER_PAGE: '页面',
    REDIRECT: '跳转',
    TERMINAL: '终端',
  };

  const actorShort: Record<string, string> = {
    USER_AGENT: '浏览器',
    AUTH_SERVER: '授权服务',
    OAUTH_PROVIDER: 'OAuth 提供方',
    SOCIAL_PROVIDER: '社交提供方',
    RESOURCE_SERVER: '资源服务',
    EXTERNAL_PROVIDER: '三方授权',
    CLIENT: '客户端',
  };

  // ── 注册 HTML 富卡片节点（模块级单次注册） ──────────
  let htmlShapeRegistered = false;
  const registerFlowCardShape = () => {
    if (htmlShapeRegistered) return;
    htmlShapeRegistered = true;

    Shape.HTML.register({
      shape: 'flow-card',
      width: 180,
      height: 80,
      effect: ['data'],
      html(cell) {
        const node = cell.getData<FlowNode & { isSelected?: boolean; dimmed?: boolean }>();
        const theme = kindTheme[node.kind] || kindTheme.TASK;
        const isSelected = !!node.isSelected;

        const root = document.createElement('div');
        root.className = 'x6-flow-card';
        root.dataset.kind = node.kind;
        if (isSelected) root.dataset.selected = 'true';

        const borderColor = isSelected ? '#4f46e5' : theme.stroke;
        const borderWidth = isSelected ? '2.5px' : '1.5px';
        const opacity = node.dimmed ? '0.35' : '1';

        root.style.cssText = [
          'display:flex',
          'flex-direction:column',
          'justify-content:space-between',
          'width:100%',
          'height:100%',
          'padding:8px 12px',
          'border-radius:10px',
          `border:${borderWidth} solid ${borderColor}`,
          `background:${theme.fill}`,
          `opacity:${opacity}`,
          'box-sizing:border-box',
          'font-family:inherit',
          'transition:opacity 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease',
        ]
          .filter(Boolean)
          .join(';');

        // 顶部行：标签 + 类型徽标
        const header = document.createElement('div');
        header.style.cssText = 'display:flex;align-items:flex-start;justify-content:space-between;gap:6px';

        const label = document.createElement('span');
        label.style.cssText =
          'display:-webkit-box;flex:1;overflow:hidden;font-size:13px;font-weight:600;color:#1e293b;line-height:1.3;word-break:break-word;-webkit-box-orient:vertical;-webkit-line-clamp:2';
        label.textContent = node.label;
        label.title = node.label;

        const kindBadge = document.createElement('span');
        kindBadge.style.cssText = `flex-shrink:0;font-size:10px;padding:1px 6px;border-radius:4px;background:${theme.accent}1a;color:${theme.accent}`;
        kindBadge.textContent = kindLabel[node.kind] || '任务';

        header.appendChild(label);
        header.appendChild(kindBadge);

        // 底部行：参与方
        const footer = document.createElement('div');
        footer.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:4px';

        const actor = document.createElement('span');
        actor.style.cssText = 'font-size:10px;color:#64748b';
        actor.textContent = actorShort[node.actorId] || node.actorId;

        footer.appendChild(actor);

        // 条件求值器标记
        if (node.conditionEvaluatorId) {
          const cond = document.createElement('span');
          cond.style.cssText = 'font-size:10px;color:#d79618;margin-left:4px';
          cond.textContent = '◇';
          footer.appendChild(cond);
        }

        root.appendChild(header);
        root.appendChild(footer);

        return root;
      },
    });
  };

  // ── 依据主路径与选中节点更新静态样式 ──────────
  const applyStaticState = (cell: import('@antv/x6').Cell, node: FlowNode) => {
    cell.setData(
      {
        ...node,
        isSelected: node.id === props.selectedNodeId,
        dimmed: !mainPath.value.nodeIds.has(node.id),
      },
      { silent: false },
    );
  };

  const resizeGraph = (targetGraph = graph) => {
    if (!targetGraph || targetGraph !== graph || !canvasRef.value) return;
    const { clientWidth: width, clientHeight: height } = canvasRef.value;
    if (width > 0 && height > 0) {
      targetGraph.resize(width, height);
      if (targetGraph.getCells().length > 0) {
        targetGraph.scale(1);
        targetGraph.translate(0, 0);
        targetGraph.zoomToFit({
          contentArea: layoutBounds,
          viewportArea: { x: 0, y: 0, width, height },
          padding: viewportPadding,
          preserveAspectRatio: true,
          minScale: 0.55,
          maxScale: props.directPath ? 1.8 : 1.2,
        });
      }
    }
  };

  const scheduleLayout = (targetGraph = graph) => {
    if (!targetGraph || targetGraph !== graph) return;
    if (layoutFrame !== undefined) window.cancelAnimationFrame(layoutFrame);
    layoutFrame = window.requestAnimationFrame(() => {
      layoutFrame = undefined;
      // ResizeObserver 与 nextTick 的回调可能在图切换后才执行；绝不能
      // 让旧实例的回调调整新的图，或访问已经 dispose 的实例。
      if (targetGraph === graph) resizeGraph(targetGraph);
    });
  };

  // ── 选中状态或主路径变化时更新所有节点 ──────────────
  const updateCellStyles = () => {
    if (!graph) return;

    // 节点：更新 data 触发 HTML 卡片重渲染
    graph.getNodes().forEach((cell) => {
      if (cell.id.startsWith('flow-')) return;
      const node = cell.getData<FlowNode>();
      if (!node) return;
      if (node.kind === 'TERMINAL') {
        const selected = node.id === props.selectedNodeId;
        const dimmed = !mainPath.value.nodeIds.has(node.id);
        cell.attr('body/fill', '#24a162');
        cell.attr('body/stroke', selected ? '#4f46e5' : '#bbf7d0');
        cell.attr('body/strokeWidth', 5);
        cell.attr('body/opacity', dimmed ? 0.35 : 1);
        cell.attr('label/fill', '#ffffff');
        return;
      }
      if (node.kind === 'CONDITION_GATEWAY') {
        // 菱形没有 HTML 卡片，明暗只能通过 attrs 表达
        const dimmed = !mainPath.value.nodeIds.has(node.id);
        cell.attr('body/opacity', dimmed ? 0.4 : 1);
        cell.attr('label/opacity', dimmed ? 0.4 : 1);
        cell.attr('body/strokeWidth', node.id === props.selectedNodeId ? 2.6 : 1.6);
        return;
      }
      applyStaticState(cell, node);
    });

    // 边
    graph.getEdges().forEach((edge) => {
      if (edge.id === 'flow-start-edge') return;
      const data = edge.getData<FlowEdge>();
      if (!data) return;
      edge.attr('line/stroke', edgeColor[data.outcome]);
      edge.attr('line/strokeWidth', 1.8);
      edge.attr('line/strokeDasharray', data.outcome === 'SKIPPED' ? '4 4' : '');
      edge.attr('line/class', 'flow-simulator-edge');
      const onPath = mainPath.value.edgeIds.has(data.id);
      edge.attr('line/strokeOpacity', onPath ? 1 : 0.3);
    });
  };

  const renderGraph = () => {
    if (!graph) return;
    const currentGraph = graph;
    const scene = getFlowTypeScene(props.flow);
    const cells = toX6Cells(
      renderableFlow.value,
      scene.lanes.map((lane) => lane.actorId),
      props.directPath,
    );
    const contentPadding = props.directPath ? 24 : 96;
    const minContentWidth = props.directPath ? 320 : 720;
    const contentWidth = Math.max(minContentWidth, ...cells.nodes.map((node) => node.x + node.width + contentPadding));
    const laneBandBottom = FLOW_LANE_TOP + scene.lanes.length * FLOW_LANE_HEIGHT + Math.max(0, scene.lanes.length - 1) * FLOW_LANE_GAP;
    // 只有跨泳道的结果边才会绕到泳道下方；按实际顶点算外溢高度，避免弹窗底部留固定空白
    const lowestEdgeY = cells.edges.reduce(
      (lowest, edge) => (edge.vertices || []).reduce((inner, vertex) => Math.max(inner, vertex.y), lowest),
      laneBandBottom,
    );
    layoutBounds = {
      x: 12,
      y: FLOW_LANE_TOP,
      width: contentWidth,
      height: laneBandBottom - FLOW_LANE_TOP + Math.max(0, lowestEdgeY + 20 - laneBandBottom),
    };

    currentGraph.clearCells();

    // 泳道背景
    scene.lanes.forEach((lane, index) => {
      const y = FLOW_LANE_TOP + index * (FLOW_LANE_HEIGHT + FLOW_LANE_GAP);
      currentGraph.addNode({
        id: `flow-lane-${lane.actorId}`,
        shape: 'rect',
        x: 12,
        y,
        width: contentWidth,
        height: FLOW_LANE_HEIGHT,
        zIndex: 0,
        attrs: {
          body: { fill: lane.color, stroke: lane.borderColor, strokeWidth: 1, rx: 16, ry: 16 },
        },
        data: { actorId: lane.actorId, description: lane.description },
      });
      currentGraph.addNode({
        id: `flow-lane-title-${lane.actorId}`,
        shape: 'rect',
        x: 30,
        y: y + 14,
        width: 116,
        height: 30,
        zIndex: 1,
        label: lane.label,
        attrs: {
          body: { fill: lane.accentColor, stroke: lane.accentColor, rx: 8, ry: 8 },
          label: { fill: '#ffffff', fontSize: 12, fontWeight: 600 },
        },
      });
    });

    // 终端节点：使用圆形（与开始节点呼应）
    // 业务节点：使用 HTML 富卡片
    cells.nodes.forEach((node) => {
      const flowNode = node.data;
      if (flowNode.kind === 'TERMINAL') {
        currentGraph.addNode({
          id: node.id,
          shape: 'circle',
          x: node.x,
          y: node.y,
          width: node.width,
          height: node.height,
          zIndex: 3,
          label: '结束',
          attrs: {
            body: { fill: '#24a162', stroke: '#bbf7d0', strokeWidth: 5, cursor: 'default' },
            label: {
              fill: '#ffffff',
              fontSize: 12,
              fontWeight: 600,
              textWrap: { width: node.width - 10, height: node.height - 10, ellipsis: true },
            },
          },
          data: { ...flowNode, isSelected: false },
        });
      } else if (flowNode.kind === 'CONDITION_GATEWAY') {
        // 条件网关是决策符号：窄菱形 + 短标签，避免与右侧同名任务卡片看起来像重复节点
        currentGraph.addNode({
          id: node.id,
          shape: 'polygon',
          x: node.x,
          y: node.y,
          width: node.width,
          height: node.height,
          zIndex: 3,
          label: '条件',
          attrs: {
            body: {
              refPoints: '0,0.5 0.5,0 1,0.5 0.5,1',
              fill: '#fffbeb',
              stroke: '#d79618',
              strokeWidth: 1.6,
              cursor: 'default',
            },
            label: {
              fill: '#b45309',
              fontSize: 11,
              fontWeight: 600,
              textWrap: { width: node.width - 34, height: node.height, ellipsis: true },
            },
          },
          ports: {
            ...node.ports,
            groups: {
              in: { position: 'left', attrs: { circle: { r: 0, magnet: true, stroke: 'transparent', fill: 'transparent' } } },
              out: { position: 'right', attrs: { circle: { r: 0, magnet: true, stroke: 'transparent', fill: 'transparent' } } },
            },
          },
          data: { ...flowNode, isSelected: false },
        });
      } else {
        currentGraph.addNode({
          id: node.id,
          shape: 'flow-card',
          x: node.x,
          y: node.y,
          width: node.width,
          height: node.height,
          zIndex: 3,
          ports: {
            ...node.ports,
            groups: {
              in: { position: 'left', attrs: { circle: { r: 0, magnet: true, stroke: 'transparent', fill: 'transparent' } } },
              out: { position: 'right', attrs: { circle: { r: 0, magnet: true, stroke: 'transparent', fill: 'transparent' } } },
            },
          },
          data: {
            ...flowNode,
            isSelected: false,
          },
        });
      }
    });

    // 开始事件装饰
    const targetNodeIds = new Set(cells.edges.map((edge) => edge.target.cell));
    const entryNodes = cells.nodes.filter((node) => !targetNodeIds.has(node.id));
    if (entryNodes.length === 1) {
      const entry = entryNodes[0];
      currentGraph.addNode({
        id: 'flow-start',
        shape: 'circle',
        x: entry.x - 82,
        y: entry.y + entry.height / 2 - 25,
        width: 50,
        height: 50,
        zIndex: 3,
        label: '开始',
        attrs: {
          body: { fill: '#2563eb', stroke: '#bfdbfe', strokeWidth: 5, cursor: 'default' },
          label: { fill: '#ffffff', fontSize: 12, fontWeight: 600 },
        },
      });
      currentGraph.addEdge({
        id: 'flow-start-edge',
        shape: 'edge',
        source: { cell: 'flow-start' },
        target: { cell: entry.id, port: 'in', connectionPoint: 'anchor' },
        zIndex: 2,
        attrs: {
          line: {
            stroke: '#64748b',
            strokeWidth: 1.8,
            targetMarker: { name: 'block', width: 9, height: 7, fill: '#64748b', stroke: '#64748b' },
          },
        },
      });
    }

    // 结果边
    const terminalNodeIds = new Set(cells.nodes.filter((n) => n.data.kind === 'TERMINAL').map((n) => n.id));
    cells.edges.forEach((edge) => {
      const { data } = edge;
      const label = edgeLabel(data);
      currentGraph.addEdge({
        ...edge,
        source: terminalNodeIds.has(edge.source.cell) ? { cell: edge.source.cell } : edge.source,
        target: terminalNodeIds.has(edge.target.cell) ? { cell: edge.target.cell } : edge.target,
        zIndex: 2,
        connector: props.directPath ? { name: 'normal' } : { name: 'rounded', args: { radius: 10 } },
        attrs: {
          line: {
            stroke: edgeColor[data.outcome],
            strokeWidth: data.outcome === GATEWAY_BRANCH_UNMATCHED ? 1.5 : 1.9,
            targetMarker: {
              name: 'block',
              width: 10,
              height: 8,
              fill: edgeColor[data.outcome],
              stroke: edgeColor[data.outcome],
            },
          },
        },
        labels: label
          ? [
              {
                position: { distance: 0.5, offset: edgeLabelOffset(data) },
                attrs: {
                  label: { text: label, fill: edgeColor[data.outcome], fontSize: 11, fontWeight: 600 },
                  body: {
                    ref: 'label',
                    fill: '#ffffff',
                    fillOpacity: 0.98,
                    stroke: '#d8e0ea',
                    strokeOpacity: 1,
                    strokeWidth: 1,
                    rx: 6,
                    ry: 6,
                    refWidth: '136%',
                    refHeight: '174%',
                    refX: '-18%',
                    refY: '-37%',
                  },
                },
              },
            ]
          : [],
      });
    });

    updateCellStyles();
    nextTick(() => scheduleLayout(currentGraph));
  };

  const createGraph = () => {
    createFrame = undefined;
    if (!canvasRef.value || !miniMapRef.value || graph) return;
    registerFlowCardShape();
    const { clientWidth: width, clientHeight: height } = canvasRef.value;
    if (width <= 0 || height <= 0) {
      createFrame = window.requestAnimationFrame(createGraph);
      return;
    }
    // Vite 热更新可能保留旧 X6 实例的 DOM；创建前强制清空，避免泳道和节点叠加。
    canvasRef.value.replaceChildren();
    miniMapRef.value.replaceChildren();
    graph = new Graph({
      container: canvasRef.value,
      width,
      height,
      background: { color: '#f5f8fc' },
      grid: { visible: true, type: 'dot', args: { color: '#dbe5f0', thickness: 1 } },
      panning: true,
      mousewheel: { enabled: true, modifiers: ['ctrl', 'meta'] },
      interacting: false,
    });
    const currentGraph = graph;
    currentGraph.use(new MiniMap({ container: miniMapRef.value, width: 138, height: 92, padding: 10, scalable: true }));
    currentGraph.on('node:click', ({ node }) => {
      if (node.id.startsWith('flow-')) return;
      const nodeData = node.getData<FlowNode>();
      if (nodeData?.kind === 'TERMINAL') return;
      // 网关是虚拟决策符号，点它等价于点它守卫的那个条件任务
      if (nodeData?.kind === 'CONDITION_GATEWAY') {
        emit('selectNode', node.id.replace(/^condition-/, ''));
        return;
      }
      emit('selectNode', node.id);
    });

    resizeObserver = new ResizeObserver(() => scheduleLayout(currentGraph));
    resizeObserver.observe(canvasRef.value);
    renderGraph();
  };

  const disposeGraph = () => {
    if (createFrame !== undefined) window.cancelAnimationFrame(createFrame);
    if (layoutFrame !== undefined) window.cancelAnimationFrame(layoutFrame);
    createFrame = undefined;
    layoutFrame = undefined;
    resizeObserver?.disconnect();
    resizeObserver = undefined;
    graph?.dispose();
    graph = undefined;
    canvasRef.value?.replaceChildren();
    miniMapRef.value?.replaceChildren();
  };

  const zoomIn = () => graph?.zoom(0.15);
  const zoomOut = () => graph?.zoom(-0.15);
  const centerContent = () => resizeGraph();
  const rebuildGraph = () => {
    disposeGraph();
    createGraph();
  };

  watch(() => props.flow, rebuildGraph, { deep: true });
  watch(() => props.selectedNodeId, updateCellStyles);
  onMounted(createGraph);
  onUnmounted(disposeGraph);

  const { hot } = import.meta as ImportMeta & { hot?: { dispose: (callback: () => void) => void } };
  if (hot) {
    hot.dispose(disposeGraph);
  }

  defineExpose({ centerContent, dispose: disposeGraph });
</script>

<style scoped lang="less">
  .flow-graph {
    position: relative;
    width: 100%;
    min-width: 0;
    min-height: 560px;
    overflow: hidden;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 14px;
    background: linear-gradient(180deg, #f8fbff 0%, #f3f7fc 100%);

    &__canvas {
      position: relative;
      display: block;
      width: 100% !important;
      min-width: 100%;
      height: 560px !important;
      min-height: 560px;

      :deep(.x6-graph-background),
      :deep(.x6-graph-grid),
      :deep(.x6-graph-svg) {
        position: absolute !important;
        inset: 0 !important;
        display: block;
        width: 100% !important;
        height: 100% !important;
      }

      :deep(.x6-graph-background-stage),
      :deep(.x6-graph-grid-stage),
      :deep(.x6-graph-svg-stage) {
        width: 100%;
        height: 100%;
      }

      :deep(.x6-port-body) {
        visibility: hidden;
      }

      // HTML 卡片节点的 foreignObject 容器
      :deep(.x6-flow-card) {
        cursor: pointer;
      }

      // 节点标签隐藏（HTML 卡片内部已自带文字）
      :deep(.x6-node .x6-text-wrap) {
        display: none;
      }
    }

    &__minimap {
      position: absolute;
      right: 14px;
      bottom: 14px;
      overflow: hidden;
      border: 1px solid #d7e2ef;
      border-radius: 10px;
      background: #ffffff;
      box-shadow: 0 8px 22px rgb(38 76 118 / 12%);
    }

    &__zoom-actions {
      position: absolute;
      top: 14px;
      right: 14px;
      display: flex;
      gap: 4px;
      padding: 4px;
      border: 1px solid #dce5ef;
      border-radius: 8px;
      background: rgb(255 255 255 / 92%);
      box-shadow: 0 4px 14px rgb(15 23 42 / 8%);
    }

    &__diagnostics {
      position: absolute;
      inset: 16px auto auto 16px;
      display: grid;
      gap: 4px;
      max-width: 55%;
      padding: 10px 12px;
      border: 1px solid #f59e0b;
      border-radius: 6px;
      background: rgb(255 251 235 / 96%);
      color: #92400e;
      font-size: 12px;
    }
  }
</style>

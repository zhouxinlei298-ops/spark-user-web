<template>
  <section class="application-resource">
    <div class="section-heading">
      <div>
        <h3>应用菜单配置</h3>
        <SpATypographyText class="section-description">控制本应用可以访问哪些菜单资源。</SpATypographyText>
      </div>
      <SpAButton type="primary" :loading="saving" @click="save">
        <template #icon><SpIcon name="icon-save" /></template>
        保存资源配置
      </SpAButton>
    </div>
    <div class="permission-matrix">
      <div class="permission-matrix__toolbar">
        <SpAInputSearch v-model:value="menuKeyword" class="permission-matrix__search" allow-clear placeholder="搜索菜单名称或编码" />
        <SpAFormItem name="menuType" label="菜单类型" class="permission-matrix__type">
          <SpSelectDS v-model="menuType" :datasource="menuTypeDataSource" placeholder="请选择菜单类型" />
        </SpAFormItem>
        <SpASpace :size="8" class="permission-matrix__summary">
          <SpATag>{{ menuIdList.length }} 个菜单</SpATag>
          <SpATag color="purple">{{ buttonIdList.length }} 个按钮</SpATag>
          <SpATag color="cyan">{{ apiIdList.length }} 个接口</SpATag>
        </SpASpace>
      </div>
      <div class="permission-matrix__body">
        <aside class="permission-matrix__tree">
          <div class="permission-matrix__tree-head">
            <SpACheckbox :checked="allVisibleChecked" :indeterminate="allVisiblePartial" @change="handleAllVisibleChange">
              <b>全选当前菜单类型</b>
            </SpACheckbox>
            <small>{{ menuIdList.length }} / {{ visibleMenuIds.length }}</small>
          </div>
          <SpATree
            v-if="visibleTreeData.length"
            :tree-data="visibleTreeData"
            :field-names="{ title: 'label', key: 'id', children: 'children' }"
            :expanded-keys="visibleExpandedRowKeys"
            :checked-keys="checkedKeysObject"
            checkable
            check-strictly
            block-node
            :selectable="false"
            :title-render="renderTreeNode"
            @expand="handleExpandedChange"
            @check="handleTreeCheck"
          />
          <SpAEmpty v-else description="当前菜单类型下没有菜单" />
        </aside>
        <section class="permission-matrix__detail">
          <template v-if="currentMenu">
            <header class="permission-matrix__detail-head">
              <div>
                <h4>{{ currentMenu.label }}</h4>
                <span>{{ currentMenuCode }}</span>
              </div>
              <SpATag v-if="currentMenuChecked" color="success">已授权访问</SpATag>
              <SpATag v-else>未授权访问</SpATag>
            </header>
            <div class="permission-matrix__section">
              <div class="permission-matrix__section-label">
                <b>按钮权限</b>
                <em>{{ checkedButtonCount }} / {{ currentMenuButtons.length }}</em>
                <span>挂在当前菜单下，控制页面内可见操作</span>
              </div>
              <SpACheckboxGroup
                v-if="currentMenuButtons.length"
                :value="currentMenuCheckedButtonIds"
                class="permission-matrix__checks"
                @change="handleButtonChange"
              >
                <SpACheckbox v-for="button in currentMenuButtons" :key="button.id" :value="button.id">{{ button.name }}</SpACheckbox>
              </SpACheckboxGroup>
              <span v-else class="permission-matrix__empty">当前菜单没有按钮权限</span>
            </div>
            <div class="permission-matrix__section">
              <div class="permission-matrix__section-label">
                <b>接口权限</b>
                <em>{{ checkedApiCount }} / {{ currentMenuApis.length }}</em>
                <span>挂在当前菜单下，控制后端资源访问</span>
              </div>
              <SpACheckboxGroup
                v-if="currentMenuApis.length"
                :value="currentMenuCheckedApiIds"
                class="permission-matrix__checks"
                @change="handleApiChange"
              >
                <SpACheckbox v-for="api in currentMenuApis" :key="api.id" :value="api.id">{{ api.name }}</SpACheckbox>
              </SpACheckboxGroup>
              <span v-else class="permission-matrix__empty">当前菜单没有接口权限</span>
            </div>
            <div v-if="changeSummary" class="permission-matrix__change">
              <b>本次变更</b>
              <span>{{ changeSummary }}</span>
            </div>
          </template>
          <SpAEmpty v-else class="permission-matrix__detail-empty" description="选择左侧菜单后维护按钮与接口权限" />
        </section>
      </div>
    </div>
  </section>
</template>

<script lang="ts" setup>
  import { computed, h, ref, watch, watchEffect } from 'vue';
  import { getApplicationResource, saveApplicationResourceBatch } from '@/api/application';
  import { message as Message } from 'antdv-next';
  import { dataSourceManager, useLoading } from '@sparkzxl/ui-components';
  import { listDictOptionsByDataTypes } from '@/api/dict';

  // ========== 补充类型定义（解决any泛滥，不改动业务逻辑） ==========
  interface MenuItem {
    id: string | number;
    label: string;
    code?: string;
    buttonList?: { id: string | number; name: string }[];
    apiList?: { id: string | number; name: string }[];
    buttonIdList?: (string | number)[];
    apiIdList?: (string | number)[];
    children?: MenuItem[];
  }

  interface ApplicationResourceRes {
    treeList: MenuItem[];
    menuIdList: (string | number)[] | null;
    buttonIdList: (string | number)[] | null;
    apiIdList: (string | number)[] | null;
  }

  // ========== Props & Emits（类型强化） ==========
  const props = defineProps({
    open: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    data: {
      type: String,
      required: false,
      default: () => '',
    },
  });

  const { setLoading } = useLoading(false);
  const saving = ref(false);

  const menuKeyword = ref('');
  const currentMenuKey = ref<string>('');
  const expandedRowKeys = ref<(string | number)[]>([]);
  const tableData = ref<MenuItem[]>([]);
  const appId = ref<string>('');
  const apiIdList = ref<(string | number)[]>([]);
  const buttonIdList = ref<(string | number)[]>([]);
  const menuIdList = ref<(string | number)[]>([]);
  const menuTypeDataSource = ref<any>();
  const menuTypeOptions = ref<{ label: string; value: any }[]>([]);
  const menuType = ref('');
  const initialSelection = ref<{ menu: (string | number)[]; button: (string | number)[]; api: (string | number)[] }>({
    menu: [],
    button: [],
    api: [],
  });
  const idSet = (list: (string | number)[]) => new Set(list.map(String));

  const findMenu = (nodes: MenuItem[] | undefined, id: string): MenuItem | undefined => {
    if (!nodes) return undefined;
    const found = nodes.find((item) => String(item.id) === id);
    if (found) return found;
    return nodes.reduce<MenuItem | undefined>((matched, item) => matched || findMenu(item.children, id), undefined);
  };

  const collectMenus = (nodes: MenuItem[] | undefined, result: MenuItem[] = []): MenuItem[] => {
    nodes?.forEach((item) => {
      result.push(item);
      collectMenus(item.children, result);
    });
    return result;
  };

  const filterTree = (nodes: MenuItem[], keyword: string): MenuItem[] =>
    nodes.reduce<MenuItem[]>((result, item) => {
      const matched =
        !keyword ||
        [item.label, item.code].some((text) =>
          String(text ?? '')
            .toLowerCase()
            .includes(keyword),
        );
      const children = filterTree(item.children ?? [], keyword);
      if (matched || children.length) {
        result.push({ ...item, children });
      }
      return result;
    }, []);

  const visibleTreeData = computed(() => filterTree(tableData.value, menuKeyword.value.trim().toLowerCase()));
  const visibleMenuIds = computed(() => collectMenus(visibleTreeData.value).map((item) => String(item.id)));
  // 树只接受当前渲染子集的 keys，避免搜索过滤后已勾选/已展开的隐藏节点触发 H36（Tree missing follow keys）。
  // 提交仍使用全量 menuIdList，不受此显示层过滤影响。
  const visibleMenuIdSet = computed(() => idSet(visibleMenuIds.value));
  const visibleCheckedMenuIds = computed(() => menuIdList.value.filter((id) => visibleMenuIdSet.value.has(String(id))));
  const visibleExpandedRowKeys = computed(() => expandedRowKeys.value.filter((key) => visibleMenuIdSet.value.has(String(key))));
  const currentMenu = computed(() => findMenu(tableData.value, currentMenuKey.value));
  const currentMenuCode = computed(() => currentMenu.value?.code || '-');
  const currentMenuChecked = computed(() => currentMenuKey.value !== '' && idSet(menuIdList.value).has(currentMenuKey.value));
  const currentMenuButtons = computed(() => (currentMenu.value?.buttonList ? currentMenu.value.buttonList : []));
  const currentMenuApis = computed(() => (currentMenu.value?.apiList ? currentMenu.value.apiList : []));
  const checkedButtonCount = computed(() => {
    const checked = idSet(buttonIdList.value);
    return currentMenuButtons.value.filter((item) => checked.has(String(item.id))).length;
  });
  // CheckboxGroup 的 v-model 会把「未渲染的其它菜单资源」整体丢弃，所以右栏只受控当前菜单的子集，
  // 变更时按当前菜单资源范围做差量合并，不替换全量数组（H35）。
  const currentMenuCheckedButtonIds = computed(() => {
    const checked = idSet(buttonIdList.value);
    return currentMenuButtons.value.filter((item) => checked.has(String(item.id))).map((item) => item.id);
  });
  const checkedApiCount = computed(() => {
    const checked = idSet(apiIdList.value);
    return currentMenuApis.value.filter((item) => checked.has(String(item.id))).length;
  });
  const currentMenuCheckedApiIds = computed(() => {
    const checked = idSet(apiIdList.value);
    return currentMenuApis.value.filter((item) => checked.has(String(item.id))).map((item) => item.id);
  });
  const allVisibleChecked = computed(
    () => visibleMenuIds.value.length > 0 && visibleMenuIds.value.every((id) => idSet(menuIdList.value).has(id)),
  );
  const allVisiblePartial = computed(() => {
    const checked = idSet(menuIdList.value);
    const hit = visibleMenuIds.value.filter((id) => checked.has(id)).length;
    return hit > 0 && hit < visibleMenuIds.value.length;
  });
  const getResourceCount = (node: { buttonList?: unknown[]; apiList?: unknown[] }) => {
    const buttonCount = Array.isArray(node.buttonList) ? node.buttonList.length : 0;
    const apiCount = Array.isArray(node.apiList) ? node.apiList.length : 0;
    return `${buttonCount}+${apiCount}`;
  };
  const selectMenu = (node: { id?: string | number }) => {
    if (node.id !== undefined && node.id !== null) currentMenuKey.value = String(node.id);
  };
  const renderTreeNode = (node: Record<string, any>) =>
    h(
      'button',
      {
        type: 'button',
        class: ['permission-matrix__node', { 'is-current': String(node.id) === currentMenuKey.value }],
        onClick: (event: Event) => {
          event.stopPropagation();
          selectMenu(node);
        },
      },
      [
        h('span', { class: 'permission-matrix__node-label' }, String(node.label ?? '')),
        h('span', { class: 'permission-matrix__node-meta' }, getResourceCount(node)),
      ],
    );
  const collectWithChildren = (node: MenuItem, result: MenuItem[] = []): MenuItem[] => {
    result.push(node);
    node.children?.forEach((child) => collectWithChildren(child, result));
    return result;
  };
  // 完全受控（2026-12-10 修复「子菜单取消后勾选框不消失」）：勾选态改由本组件推导，并配合模板上的 check-strictly
  // 原样渲染——否则框架 conductCheck 会把「父节点已勾选」反向覆盖成「全部子节点勾选」。
  // 推导规则与框架联动保持一致：后代全部勾选 → 自身勾选；自身已授权或存在已勾选后代 → 半选。
  const checkedKeysObject = computed(() => {
    const checkedSet = idSet(visibleCheckedMenuIds.value);
    const checked: (string | number)[] = [];
    const halfChecked: (string | number)[] = [];
    collectMenus(visibleTreeData.value).forEach((node) => {
      const descendants = collectWithChildren(node).slice(1);
      const checkedDescendants = descendants.filter((item) => checkedSet.has(String(item.id)));
      if (!descendants.length) {
        if (checkedSet.has(String(node.id))) checked.push(node.id);
      } else if (checkedDescendants.length === descendants.length) {
        checked.push(node.id);
      } else if (checkedSet.has(String(node.id)) || checkedDescendants.length) {
        halfChecked.push(node.id);
      }
    });
    return { checked, halfChecked };
  });
  const collectResources = (nodes: MenuItem[]) => {
    const buttonIds: (string | number)[] = [];
    const apiIds: (string | number)[] = [];
    nodes.forEach((node) => {
      node.buttonList?.forEach((item) => {
        if (!buttonIds.includes(item.id)) buttonIds.push(item.id);
      });
      node.apiList?.forEach((item) => {
        if (!apiIds.includes(item.id)) apiIds.push(item.id);
      });
    });
    return { buttonIds, apiIds };
  };
  // 用户在右栏显式取消的资源：勾选菜单自动补资源时必须跳过这些 ID，
  // 否则「取消某个按钮 / 接口」会被随后任意一次树勾选（勾别的菜单、取消再勾、全选）按「菜单资源全集」补回。
  // 语义边界：菜单仍是已授权（可访问页面、但没有该操作权限）；重新勾选该资源、整棵菜单取消后重新勾选、
  // 取消全选、重新加载都会释放记录，恢复菜单默认的全量资源。记录只在当前编辑会话内有效。
  const clearedResourceIds = new Set<string>();
  const syncClearedResources = (menuResourceIds: (string | number)[], nextIds: (string | number)[]) => {
    const nextIdSet = idSet(nextIds);
    menuResourceIds.forEach((id) => {
      if (nextIdSet.has(String(id))) clearedResourceIds.delete(String(id));
      else clearedResourceIds.add(String(id));
    });
  };
  const releaseClearedResources = (nodes: MenuItem[]) => {
    const { buttonIds, apiIds } = collectResources(nodes);
    buttonIds.concat(apiIds).forEach((id) => clearedResourceIds.delete(String(id)));
  };
  const syncResourceSelection = (
    allIds: (string | number)[],
    isSelected: (node: MenuItem) => boolean,
    resourceIdsOf: (node: MenuItem) => (string | number)[],
  ) => {
    const unselectedResourceIds = idSet(
      collectMenus(tableData.value)
        .filter((node) => !isSelected(node))
        .flatMap(resourceIdsOf),
    );
    const retainedIds = allIds.filter((id) => !unselectedResourceIds.has(String(id)));
    const retainedIdSet = idSet(retainedIds);
    const addedIds: (string | number)[] = [];
    collectMenus(tableData.value)
      .filter(isSelected)
      .flatMap(resourceIdsOf)
      .forEach((id) => {
        if (retainedIdSet.has(String(id))) return;
        retainedIdSet.add(String(id));
        addedIds.push(id);
      });
    return [...retainedIds, ...addedIds];
  };
  const applyMenuSelection = (menuIds: (string | number)[]) => {
    const targetIds = new Set(menuIds.map(String));
    const selectedNodes = collectMenus(tableData.value).filter((item) => targetIds.has(String(item.id)));
    menuIdList.value = selectedNodes.map((item) => item.id);
    buttonIdList.value = syncResourceSelection(
      buttonIdList.value,
      (node) => targetIds.has(String(node.id)),
      (node) => collectResources([node]).buttonIds,
    ).filter((id) => !clearedResourceIds.has(String(id)));
    apiIdList.value = syncResourceSelection(
      apiIdList.value,
      (node) => targetIds.has(String(node.id)),
      (node) => collectResources([node]).apiIds,
    ).filter((id) => !clearedResourceIds.has(String(id)));
  };
  // 入参 checked 是 Tree 的勾选集；父子联动与资源收集由 applyMenuSelection 以 menuIdList 为准重算，
  // 不直接采信 checked（半选态下它不含被联动取消的子节点）。
  const handleTreeCheck = (_checked: unknown, info: { node?: { id?: string | number } }) => {
    const nodeId = info.node?.id;
    if (nodeId === undefined || nodeId === null) return;
    const node = findMenu(tableData.value, String(nodeId));
    if (!node) return;
    if (idSet(menuIdList.value).has(String(nodeId))) {
      const childNodes = collectWithChildren(node);
      // 整棵菜单撤销后释放其下的「显式取消」记录：重新勾选应恢复菜单默认的全量资源
      releaseClearedResources(childNodes);
      const childIds = childNodes.map((item) => String(item.id));
      applyMenuSelection(menuIdList.value.filter((id) => !childIds.includes(String(id))));
    } else {
      applyMenuSelection([...menuIdList.value, ...collectWithChildren(node).map((item) => item.id)]);
    }
  };
  const handleAllVisibleChange = (event: { target: { checked: boolean } }) => {
    if (!event.target.checked) {
      // 取消全选同样释放记录，避免「取消全选 → 再全选」时部分资源被永久压住
      releaseClearedResources(collectMenus(visibleTreeData.value));
      applyMenuSelection(menuIdList.value.filter((id) => !visibleMenuIds.value.includes(String(id))));
    } else {
      const ids = visibleMenuIds.value
        .map((id) => findMenu(tableData.value, id)?.id)
        .filter((id): id is string | number => id !== undefined);
      applyMenuSelection([...menuIdList.value, ...ids]);
    }
  };
  const changeSummary = computed(() => {
    const added =
      menuIdList.value.filter((id) => !idSet(initialSelection.value.menu).has(String(id))).length +
      buttonIdList.value.filter((id) => !idSet(initialSelection.value.button).has(String(id))).length +
      apiIdList.value.filter((id) => !idSet(initialSelection.value.api).has(String(id))).length;
    const removed =
      initialSelection.value.menu.filter((id) => !idSet(menuIdList.value).has(String(id))).length +
      initialSelection.value.button.filter((id) => !idSet(buttonIdList.value).has(String(id))).length +
      initialSelection.value.api.filter((id) => !idSet(apiIdList.value).has(String(id))).length;
    if (added === 0 && removed === 0) return '';
    return `新增 ${added} 项，移除 ${removed} 项`;
  });

  // ========== 数据请求（修复传参bug + 异常处理） ==========
  const fetchData = async (type: string | null) => {
    const menuTypeVal = type === null ? '' : type;
    if (!appId.value) return;

    setLoading(true);
    try {
      const param = {
        appId: appId.value,
        menuType: menuTypeVal,
      };
      const data = (await getApplicationResource(param)) as ApplicationResourceRes;
      tableData.value = data.treeList || [];
      // 重新加载即新会话：清空「显式取消」记录，避免跨保存 / 切换菜单类型残留
      clearedResourceIds.clear();
      const currentTreeIds = idSet(collectMenus(tableData.value).map((item) => item.id));
      menuIdList.value = data.menuIdList === null ? [] : data.menuIdList.filter((id) => currentTreeIds.has(String(id)));
      buttonIdList.value = data.buttonIdList === null ? [] : data.buttonIdList;
      apiIdList.value = data.apiIdList === null ? [] : data.apiIdList;
      initialSelection.value = {
        menu: [...menuIdList.value],
        button: [...buttonIdList.value],
        api: [...apiIdList.value],
      };
      // 展开：已授权菜单 + 已选菜单的父级，默认选中第一个菜单展示右栏
      const parentIds = collectMenus(tableData.value)
        .filter((item) => item.children?.some((child) => idSet(menuIdList.value).has(String(child.id))))
        .map((item) => item.id);
      // menuIdList 可能含其它菜单类型（如 H5 端）的 ID，当前树里不存在；只展开当前树内的节点，
      // 否则 antdv-next Tree 会报 "Tree missing follow keys"（H36）。
      expandedRowKeys.value = Array.from(new Set([...menuIdList.value, ...parentIds].map(String).filter((id) => currentTreeIds.has(id))));
      if (!findMenu(tableData.value, currentMenuKey.value)) {
        const firstMenu = collectMenus(tableData.value)[0];
        currentMenuKey.value = firstMenu ? String(firstMenu.id) : '';
      }
    } catch {
      Message.error('获取应用资源数据失败，请重试');
    } finally {
      setLoading(false); // 确保loading一定会关闭
    }
  };

  const loadDataSource = async () => {
    const optionMap = await listDictOptionsByDataTypes(['menuType']);
    menuTypeOptions.value = (optionMap.menuType || []) as { label: string; value: any }[];
    menuTypeDataSource.value = dataSourceManager.createStaticSource(menuTypeOptions.value);
  };

  // ========== 事件处理（修复核心bug） ==========
  const handleExpandedChange = (rowKeys: (string | number)[]) => {
    expandedRowKeys.value = rowKeys;
  };

  const mergeResourceSelection = (allIds: (string | number)[], menuResourceIds: (string | number)[], nextIds: (string | number)[]) => {
    const menuIdSet = idSet(menuResourceIds);
    const kept = allIds.filter((id) => !menuIdSet.has(String(id)));
    const nextIdSet = idSet(nextIds);
    const added = menuResourceIds.filter((id) => nextIdSet.has(String(id)));
    return [...kept, ...added];
  };
  const handleButtonChange = (values: (string | number)[]) => {
    const menuButtonIds = currentMenuButtons.value.map((item) => item.id);
    buttonIdList.value = mergeResourceSelection(buttonIdList.value, menuButtonIds, values);
    syncClearedResources(menuButtonIds, values);
    const hasCheckedResource =
      currentMenuButtons.value.some((item) => idSet(buttonIdList.value).has(String(item.id))) ||
      currentMenuApis.value.some((item) => idSet(apiIdList.value).has(String(item.id)));
    if (hasCheckedResource && currentMenuKey.value && !idSet(menuIdList.value).has(currentMenuKey.value)) {
      const currentMenuId = currentMenu.value?.id;
      menuIdList.value =
        currentMenuId !== undefined && menuIdList.value.includes(currentMenuId)
          ? menuIdList.value
          : [...menuIdList.value, currentMenuId].filter((id): id is string | number => id !== undefined);
    }
  };
  const handleApiChange = (values: (string | number)[]) => {
    const menuApiIds = currentMenuApis.value.map((item) => item.id);
    apiIdList.value = mergeResourceSelection(apiIdList.value, menuApiIds, values);
    syncClearedResources(menuApiIds, values);
    // 右栏只维护当前菜单的按钮与接口；勾选任一权限点视同授权当前菜单，取消全部权限点不自动取消菜单（菜单由左树维护）。
    const hasCheckedResource =
      currentMenuButtons.value.some((item) => idSet(buttonIdList.value).has(String(item.id))) ||
      currentMenuApis.value.some((item) => idSet(apiIdList.value).has(String(item.id)));
    if (hasCheckedResource && currentMenuKey.value && !idSet(menuIdList.value).has(currentMenuKey.value)) {
      const currentMenuId = currentMenu.value?.id;
      menuIdList.value =
        currentMenuId !== undefined && menuIdList.value.includes(currentMenuId)
          ? menuIdList.value
          : [...menuIdList.value, currentMenuId].filter((id): id is string | number => id !== undefined);
    }
  };

  // ========== 提交逻辑 ==========
  const validateAndSubmit = async (): Promise<boolean> => {
    setLoading(true);
    try {
      const resourceIds = apiIdList.value.concat(buttonIdList.value);
      const submitData = {
        appId: appId.value,
        menuType: menuType.value,
        resourceIds,
        menuIds: menuIdList.value,
      };
      const result = await saveApplicationResourceBatch(submitData);
      if (result) {
        Message.success('操作成功');
        // 保存后按当前菜单类型回读，保持与初始化同一路径：传 null 会把类型置空，
        // 后端随即按「全部类型」返回混合树，回显与刚保存的数据不再对应。
        await fetchData(menuType.value);
        return true;
      }
      Message.error('操作失败');
      return false;
    } catch {
      Message.error('保存失败，请重试');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    saving.value = true;
    try {
      await validateAndSubmit();
    } finally {
      saving.value = false;
    }
  };

  defineExpose({
    validateAndSubmit,
  });

  // ========== 初始化逻辑 ==========
  const initFormModal = async (open: boolean) => {
    if (open) {
      await loadDataSource();
      appId.value = props.data;
      // 打开即明确菜单类型：后端读端点对空类型按「全部类型」处理（范围与树均为类型混合态），
      // 未选类型就勾选会在保存时被「菜单类型不能为空」拒绝。默认选中第一个类型，
      // 让回显树/授权列表从一开始就落在单一类型上（2026-12-08 对称回补 AUW 同款修复）。
      if (!menuType.value) {
        const firstOption = menuTypeOptions.value[0];
        if (firstOption) {
          menuType.value = String(firstOption.value);
          return;
        }
      }
      await fetchData(menuType.value);
    }
  };

  watch(
    () => menuType.value,
    (newValue) => {
      if (newValue !== undefined && newValue !== '') {
        fetchData(newValue);
      }
    },
    {
      deep: true,
      immediate: true,
    },
  );

  watchEffect(() => {
    initFormModal(props.open);
  });
</script>

<style scoped lang="less">
  .section-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 20px;

    h3 {
      margin: 0 0 4px;
      font-size: 16px;
      font-weight: 500;
      line-height: 24px;
    }

    .section-description {
      display: block;
      max-width: 720px;
      color: var(--sp-color-text-tertiary);
      font-size: 13px;
      line-height: 20px;
    }
  }

  @media (max-width: 768px) {
    .section-heading {
      flex-direction: column;
    }
  }
</style>

<template>
  <SpAModal
    v-model:open="modalVisible"
    :width="1000"
    title="角色权限配置"
    ok-text="确定"
    cancel-text="关闭"
    destroy-on-hidden
    @ok="handleBeforeOk"
    @cancel="handleClose"
  >
    <div class="permission-matrix permission-matrix--dialog">
      <div class="permission-matrix__toolbar">
        <SpAInputSearch v-model:value="menuKeyword" class="permission-matrix__search" allow-clear placeholder="搜索菜单名称或编码" />
        <SpAFormItem name="menuType" label="菜单类型" class="permission-matrix__type">
          <SpSelectDS v-model="menuType" :datasource="menuTypeDataSource" placeholder="请选择菜单类型" />
        </SpAFormItem>
        <SpASpace :size="8" class="permission-matrix__summary">
          <SpATag>{{ menuSummary }}</SpATag>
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
                <SpACheckbox v-for="api in currentMenuApis" :key="api.id" :value="api.id">
                  <span class="permission-matrix__api-name">{{ api.name }}</span>
                </SpACheckbox>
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
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, h, ref, watch, watchEffect } from 'vue';
  import { roleAuthorityList, saveRoleAuthorityBatch } from '@/api/role';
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

  interface RoleAuthorityRes {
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
      type: Object,
      required: true,
      default: () => null,
      validator: (val: any) => !val || Object.keys(val).length === 0 || 'id' in val, // 允许空值、空对象或含id的对象
    },
  });
  const emit = defineEmits(['event']);

  const { setLoading } = useLoading(false);
  const modalVisible = ref(props.open);
  const initFormModal = (data: boolean) => {
    modalVisible.value = data;
  };
  const menuKeyword = ref('');
  const currentMenuKey = ref<string>('');
  // ========== 业务状态（补充类型） ==========
  const expandedRowKeys = ref<(string | number)[]>([]);
  const tableData = ref<MenuItem[]>([]);
  const roleId = ref<string | number>('');
  const apiIdList = ref<(string | number)[]>([]);
  const buttonIdList = ref<(string | number)[]>([]);
  const menuIdList = ref<(string | number)[]>([]);
  const menuTypeDataSource = ref<any>();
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
  const menuSummary = computed(() => `${menuIdList.value.length} 个菜单`);
  const getResourceCount = (node: { buttonList?: unknown[]; apiList?: unknown[] }) => {
    const buttonCount = Array.isArray(node.buttonList) ? node.buttonList.length : 0;
    const apiCount = Array.isArray(node.apiList) ? node.apiList.length : 0;
    return buttonCount + apiCount > 0 ? `${buttonCount}+${apiCount}` : '0+0';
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
  // 显示态必须与提交态（menuIdList）严格同源，否则 handleTreeCheck 的取反判断会与界面不一致：
  //   · 勾选  ⇔ 该节点 id 在 menuIdList 中（不再用「后代全勾选」把父节点升级为勾选，避免
  //     「界面全选、请求缺父菜单」以及点一下反而取消整棵子树）；
  //   · 半选  ⇔ 自身未授权但存在已授权后代（半选框点击＝全选子树，符合通用语义）。
  // 后序遍历，复杂度 O(n)，避免每次勾选都重算全部后代集合。
  const checkedKeysObject = computed(() => {
    const checkedSet = idSet(visibleCheckedMenuIds.value);
    const checked: (string | number)[] = [];
    const halfChecked: (string | number)[] = [];
    const walk = (node: MenuItem): boolean => {
      let hasCheckedDescendant = false;
      (node.children || []).forEach((child) => {
        if (walk(child)) hasCheckedDescendant = true;
      });
      const selfChecked = checkedSet.has(String(node.id));
      if (selfChecked) {
        checked.push(node.id);
      } else if (hasCheckedDescendant) {
        halfChecked.push(node.id);
      }
      return selfChecked || hasCheckedDescendant;
    };
    (visibleTreeData.value || []).forEach(walk);
    return { checked, halfChecked };
  });

  const mergeSelection = (currentIds: (string | number)[], additions: (string | number)[]) => {
    const existingIds = idSet(currentIds);
    const mergedIds = [...currentIds];
    additions.forEach((id) => {
      if (existingIds.has(String(id))) return;
      mergedIds.push(id);
      existingIds.add(String(id));
    });
    return mergedIds;
  };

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
  const applyMenuSelection = (nodes: MenuItem[], checked: boolean) => {
    const affectedMenuIds = idSet(nodes.map((node) => node.id));
    const affectedResources = collectResources(nodes);
    const unaffectedMenuIds = menuIdList.value.filter((id) => !affectedMenuIds.has(String(id)));
    const nextMenuIds = checked
      ? mergeSelection(
          unaffectedMenuIds,
          nodes.map((node) => node.id),
        )
      : unaffectedMenuIds;
    const affectedButtonIds = idSet(affectedResources.buttonIds);
    const affectedApiIds = idSet(affectedResources.apiIds);
    const unaffectedButtonIds = buttonIdList.value.filter((id) => !affectedButtonIds.has(String(id)));
    const unaffectedApiIds = apiIdList.value.filter((id) => !affectedApiIds.has(String(id)));
    const nextButtonIds = checked
      ? mergeSelection(
          unaffectedButtonIds,
          affectedResources.buttonIds.filter((id) => !clearedResourceIds.has(String(id))),
        )
      : unaffectedButtonIds;
    const nextApiIds = checked
      ? mergeSelection(
          unaffectedApiIds,
          affectedResources.apiIds.filter((id) => !clearedResourceIds.has(String(id))),
        )
      : unaffectedApiIds;
    menuIdList.value = nextMenuIds;
    buttonIdList.value = nextButtonIds;
    apiIdList.value = nextApiIds;
  };
  // 入参 checked 是 Tree 的勾选集；父子联动与资源收集由 applyMenuSelection 以 menuIdList 为准重算，
  // 不直接采信 checked（半选态下它不含被联动取消的子节点）。
  const handleTreeCheck = (_checked: unknown, info: { node?: { id?: string | number } }) => {
    const nodeId = info.node?.id;
    if (nodeId === undefined || nodeId === null) return;
    const node = findMenu(tableData.value, String(nodeId));
    if (!node) return;
    const nodeKey = String(nodeId);
    const checked = !idSet(menuIdList.value).has(nodeKey);
    const childNodes = collectWithChildren(node);
    // 整棵菜单撤销后释放其下的「显式取消」记录：重新勾选应恢复菜单默认的全量资源
    if (!checked) releaseClearedResources(childNodes);
    applyMenuSelection(childNodes, checked);
  };
  const handleAllVisibleChange = (event: { target: { checked: boolean } }) => {
    const visibleNodes = collectMenus(visibleTreeData.value);
    // 取消全选同样释放记录，避免「取消全选 → 再全选」时部分资源被永久压住
    if (!event.target.checked) releaseClearedResources(visibleNodes);
    applyMenuSelection(visibleNodes, event.target.checked);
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
    if (!roleId.value) return;

    setLoading(true);
    try {
      const param = {
        roleId: roleId.value,
        menuType: menuTypeVal,
      };
      const data = (await roleAuthorityList(param)) as RoleAuthorityRes;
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
      Message.error('获取权限数据失败，请重试');
    } finally {
      setLoading(false); // 确保loading一定会关闭
    }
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
      menuIdList.value = mergeSelection(menuIdList.value, currentMenu.value ? [currentMenu.value.id] : []);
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
      menuIdList.value = mergeSelection(menuIdList.value, currentMenu.value ? [currentMenu.value.id] : []);
    }
  };

  // ========== 重置 & 关闭逻辑（保留原有） ==========
  const reset = () => {
    roleId.value = '';
    clearedResourceIds.clear();
    menuType.value = '';
    menuKeyword.value = '';
    currentMenuKey.value = '';
    apiIdList.value = [];
    buttonIdList.value = [];
    menuIdList.value = [];
    expandedRowKeys.value = [];
    tableData.value = [];
    initFormModal(false);
  };

  const handleClose = () => {
    reset();
    emit('event', 'closeRoleAuthority', false);
  };

  // ========== 提交逻辑（异常处理优化） ==========
  const handleBeforeOk = async () => {
    setLoading(true);
    try {
      const resourceIds = apiIdList.value.concat(buttonIdList.value);
      const submitData = {
        roleId: roleId.value,
        menuType: menuType.value,
        resourceIds,
        menuIds: menuIdList.value,
      };
      const result = await saveRoleAuthorityBatch(submitData);
      if (result) {
        Message.success('操作成功');
        reset();
        emit('event', 'search');
        modalVisible.value = false;
      } else {
        Message.error({
          content: '操作失败',
          duration: 2,
        });
      }
    } catch (error) {
      console.error('保存角色权限失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // ========== 初始化逻辑 ==========
  const initFormData = async (data: any) => {
    const optionMap = await listDictOptionsByDataTypes(['menuType']);
    const menuTypeOptions = optionMap.menuType || [];
    menuTypeDataSource.value = dataSourceManager.createStaticSource(menuTypeOptions);
    menuType.value = String(menuTypeOptions[0]?.value ?? '');
    if (data && data?.id) {
      roleId.value = data.id;
    }
  };
  watch(
    () => menuType.value,
    (newValue) => {
      fetchData(newValue);
    },
    {
      deep: true,
      immediate: true,
    },
  );

  watchEffect(() => {
    // 在这里，你可以访问watchedValue的最新值
    initFormModal(props.open);
    if (props.open) {
      initFormData(props.data);
    }
  });
</script>

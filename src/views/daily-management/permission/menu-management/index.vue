<template>
  <div class="menu-admin-page">
    <div class="master-detail master-detail--split">
      <aside class="master-detail__aside">
        <header class="master-detail__head">
          <div>
            <b>菜单结构</b>
            <span>{{ menuTypeCaption }} · {{ menuCount }} 个菜单</span>
          </div>
          <div class="master-detail__head-actions">
            <SpATooltip title="新建菜单">
              <button type="button" class="master-detail__icon-btn" @click="addData"><SpIcon name="PlusOutlined" /></button>
            </SpATooltip>
            <SpATooltip title="导入菜单">
              <button type="button" class="master-detail__icon-btn" @click="uploadData"><SpIcon name="InboxOutlined" /></button>
            </SpATooltip>
            <SpATooltip title="导出菜单">
              <button type="button" class="master-detail__icon-btn" @click="exportData"><SpIcon name="DownloadOutlined" /></button>
            </SpATooltip>
          </div>
        </header>
        <div class="master-detail__search">
          <SpAInputSearch v-model:value="menuKeyword" allow-clear placeholder="搜索菜单名称或编码" />
        </div>
        <div class="master-detail__search master-detail__search--type">
          <SpSelectDS
            v-model="queryParam.type"
            :datasource="menuTypeDataSource"
            placeholder="全部菜单类型"
            allow-clear
            @change="handleTypeChange"
          />
        </div>
        <div class="master-detail__tree">
          <SpASpin :spinning="loading">
            <SpATree
              v-if="visibleTreeData.length"
              :tree-data="visibleTreeData"
              :field-names="{ title: 'label', key: 'id', children: 'children' }"
              :expanded-keys="expandedKeysForDisplay"
              block-node
              :title-render="renderTreeNode"
              @expand="handleExpandedChange"
              @select="handleSelect"
            />
            <SpAEmpty v-else :description="menuKeyword ? '没有匹配的菜单' : '当前菜单类型下没有菜单'" />
          </SpASpin>
        </div>
        <footer class="master-detail__foot">
          <SpAButton type="link" size="small" @click="toggleExpandAll">{{ allExpanded ? '收起全部' : '展开全部' }}</SpAButton>
          <span>按钮 + 接口</span>
        </footer>
      </aside>

      <section class="master-detail__content master-detail__content--card">
        <template v-if="currentMenu">
          <header class="master-detail__content-head">
            <div>
              <span class="master-detail__crumb">{{ menuBreadcrumb }}</span>
              <h3>{{ currentMenu.label }}</h3>
            </div>
            <div class="master-detail__actions">
              <SpAButton @click="editData(currentMenu)">编辑菜单</SpAButton>
              <SpAPopconfirm
                title="确定删除该菜单？"
                :ok-button-props="DANGER_OK_BUTTON_PROPS"
                ok-text="删除"
                @confirm="deleteData(currentMenu)"
              >
                <SpAButton danger>删除</SpAButton>
              </SpAPopconfirm>
              <SpAButton type="primary" @click="createResource">
                <template #icon><SpIcon name="PlusOutlined" /></template>
                新建资源
              </SpAButton>
            </div>
          </header>
          <div class="master-detail__meta">
            <div
              ><span>菜单编码</span><code>{{ currentMenu.code || '-' }}</code></div
            >
            <div
              ><span>菜单路径</span><code>{{ currentMenu.path || '-' }}</code></div
            >
            <div
              ><span>端 / 位置</span><b>{{ scopeText }}</b></div
            >
            <div
              ><span>排序</span><b>{{ currentMenu.sort ?? '-' }}</b></div
            >
            <div>
              <span>状态</span>
              <SpATag v-if="detailStatus !== undefined" :color="detailStatus ? 'success' : 'default'">
                {{ detailStatus ? '启用' : '停用' }}
              </SpATag>
              <span v-else>-</span>
            </div>
          </div>
          <MenuResource ref="resourcePanel" :menu-id="currentMenu.id" :menu-label="currentMenu.label" @refresh="refreshCurrent" />
        </template>
        <div v-else class="master-detail__empty">
          <SpAEmpty :description="menuKeyword ? '左侧没有匹配的菜单' : '暂无菜单，可先新建菜单'" />
        </div>
      </section>
    </div>

    <SpEditModal
      v-model:open="editFormVisible"
      :config="editFormConfig"
      :title="editFormTitle"
      :data="editParam"
      :internal-fields="[]"
      :custom-form-configs="[{ name: 'customDataForm', title: '菜单附加信息', dataKey: 'customData' }]"
      @event="handleEvent"
    >
      <template #customDataForm="{ data, updateData, initKey }">
        <ExtendedAttributeForm :model-value="data" type="menu" :init-key="initKey" @update:model-value="updateData" />
      </template>
    </SpEditModal>

    <SpAModal
      v-model:open="importVisible"
      :width="600"
      title="导入菜单"
      ok-text="确定"
      cancel-text="关闭"
      destroy-on-hidden
      :after-close="resetImportUpload"
      @ok="closeImportModal"
      @cancel="closeImportModal"
    >
      <SpAUploadDragger
        v-model:file-list="importFileList"
        :headers="headers"
        accept=".json"
        :max-count="1"
        :action="MENU_IMPORT_ACTION"
        list-type="text"
        :before-upload="beforeUpload"
        @change="onUploadChange"
      >
        <p class="ant-upload-drag-icon">
          <SpIcon name="InboxOutlined" />
        </p>
        <p class="ant-upload-text">点击或拖拽 JSON 文件到此处导入</p>
        <p class="ant-upload-hint">仅支持 .json 文件，导入前会二次确认</p>
      </SpAUploadDragger>
    </SpAModal>
  </div>
</template>

<script lang="ts" setup>
  import { computed, h, onMounted, ref } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { deleteById, exportMenuJson, getById, treeList } from '@/api/menu';
  import { listDictOptionsByDataTypes } from '@/api/dict';
  import { message as Message, Modal } from 'antdv-next';
  import type { UploadFile as FileItem } from 'antdv-next';
  import { dataSourceManager, useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import { bffAdminAction, fileUploadHeaders } from '@/utils/file-upload';
  import ExtendedAttributeForm from '@/components/ExtendedAttributeForm/index.vue';
  import MenuResource from './module/MenuResource.vue';
  import { resolveDependencies } from './module/data-handlers';
  import editFormJson from './module/data-config.json';

  interface MenuItem {
    id: string | number;
    label: string;
    code?: string;
    path?: string;
    type?: string;
    typeName?: string;
    positionName?: string;
    sort?: number;
    children?: MenuItem[];
    buttonList?: { id: string | number; name?: string }[];
    apiList?: { id: string | number; name?: string }[];
  }

  defineComponent({ MenuResource, ExtendedAttributeForm });

  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建菜单');
  const editFormVisible = ref(false);
  const importVisible = ref(false);
  const importFileList = ref<FileItem[]>([]);
  const MENU_IMPORT_ACTION = bffAdminAction('/menu/import');
  const headers = ref({});
  const editParam = ref<any>({});
  const queryParam = ref<any>({});
  const menuKeyword = ref('');
  const menuTypeDataSource = ref<any>();
  const menuTypeOptions = ref<{ label: string; value: any }[]>([]);
  const menuTypeCaption = ref('全部类型');
  const treeData = ref<MenuItem[]>([]);
  const expandedRowKeys = ref<(string | number)[]>([]);
  const currentMenuKey = ref<string>('');
  const detailStatus = ref<boolean | undefined>(undefined);
  const resourcePanel = ref<{ openCreate: () => void }>();
  const editFormConfig = ref();

  onMounted(async () => {
    try {
      editFormConfig.value = resolveDependencies(editFormJson as any);
      const optionMap = await listDictOptionsByDataTypes(['menuType']);
      menuTypeOptions.value = (optionMap.menuType || []) as { label: string; value: any }[];
      menuTypeDataSource.value = dataSourceManager.createStaticSource(menuTypeOptions.value);
    } catch {
      Message.error('加载菜单类型失败，请重试');
    }
  });

  const collectMenus = (nodes: MenuItem[] | undefined, result: MenuItem[] = []): MenuItem[] => {
    nodes?.forEach((item) => {
      result.push(item);
      collectMenus(item.children, result);
    });
    return result;
  };

  const findMenu = (nodes: MenuItem[] | undefined, id: string): MenuItem | undefined => {
    if (!nodes) return undefined;
    const found = nodes.find((item) => String(item.id) === id);
    if (found) return found;
    return nodes.reduce<MenuItem | undefined>((matched, item) => matched || findMenu(item.children, id), undefined);
  };

  const findMenuPath = (nodes: MenuItem[] | undefined, id: string, trail: MenuItem[] = []): MenuItem[] => {
    if (!nodes) return [];
    return nodes.reduce<MenuItem[]>((matched, item) => {
      if (matched.length) return matched;
      const next = [...trail, item];
      if (String(item.id) === id) return next;
      return findMenuPath(item.children, id, next);
    }, []);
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

  const visibleTreeData = computed(() => filterTree(treeData.value, menuKeyword.value.trim().toLowerCase()));
  // 搜索命中节点的子级默认展开：filterTree 会保留命中节点的祖先，若不展开，用户搜索后看不到实际匹配项。
  const expandedKeysForDisplay = computed<(string | number)[]>(() =>
    menuKeyword.value.trim()
      ? collectMenus(visibleTreeData.value)
          .filter((item) => (item.children?.length ?? 0) > 0)
          .map((item) => item.id)
      : expandedRowKeys.value,
  );
  const menuCount = computed(() => collectMenus(visibleTreeData.value).length);
  const currentMenu = computed(() => findMenu(treeData.value, currentMenuKey.value));
  const menuBreadcrumb = computed(() => {
    const path = findMenuPath(treeData.value, currentMenuKey.value).map((item) => item.label);
    return path.length ? path.join(' / ') : '-';
  });
  const scopeText = computed(() => {
    const menu = currentMenu.value;
    if (!menu) return '-';
    return [menu.typeName || menu.type, menu.positionName].filter(Boolean).join(' · ') || '-';
  });
  const allExpanded = computed(() => {
    const expandableIds = collectMenus(treeData.value)
      .filter((item) => (item.children?.length ?? 0) > 0)
      .map((item) => String(item.id));
    return expandableIds.length > 0 && expandableIds.every((id) => expandedKeysForDisplay.value.map(String).includes(id));
  });

  const getResourceCount = (node: MenuItem) => {
    const buttonCount = Array.isArray(node.buttonList) ? node.buttonList.length : 0;
    const apiCount = Array.isArray(node.apiList) ? node.apiList.length : 0;
    return `${buttonCount}+${apiCount}`;
  };

  const renderTreeNode = (node: Record<string, any>) =>
    h('span', { class: ['master-detail__node', { 'is-current': String(node.id) === currentMenuKey.value }] }, [
      h('span', { class: 'master-detail__node-label' }, String(node.label ?? '')),
      h('span', { class: 'master-detail__node-meta' }, getResourceCount(node as MenuItem)),
    ]);

  const handleSelect = (selectedKeys: (string | number)[]) => {
    if (selectedKeys.length) currentMenuKey.value = String(selectedKeys[0]);
  };

  const handleExpandedChange = (rowKeys: (string | number)[]) => {
    expandedRowKeys.value = rowKeys;
  };

  const toggleExpandAll = () => {
    expandedRowKeys.value = allExpanded.value
      ? []
      : collectMenus(treeData.value)
          .filter((item) => (item.children?.length ?? 0) > 0)
          .map((item) => item.id);
  };

  const selectFirstMenu = () => {
    const first = collectMenus(treeData.value)[0];
    currentMenuKey.value = first ? String(first.id) : '';
  };

  const loadDetail = async () => {
    detailStatus.value = undefined;
    if (!currentMenuKey.value) return;
    try {
      const detail = await getById({ id: currentMenuKey.value });
      if (String(detail?.id) === currentMenuKey.value) detailStatus.value = detail?.status;
    } catch {
      detailStatus.value = undefined;
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      treeData.value = (await treeList(queryParam.value)) as MenuItem[];
      if (!findMenu(treeData.value, currentMenuKey.value)) selectFirstMenu();
      expandedRowKeys.value = Array.from(
        new Set([...expandedRowKeys.value, ...findMenuPath(treeData.value, currentMenuKey.value).map((item) => item.id)]),
      );
      await loadDetail();
    } catch {
      Message.error('获取菜单树失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const refreshCurrent = () => {
    fetchData();
  };

  const handleTypeChange = (value: any) => {
    menuTypeCaption.value = menuTypeOptions.value.find((item) => String(item.value) === String(value))?.label || '全部类型';
    fetchData();
  };

  const addData = () => {
    editFormTitle.value = '新建菜单';
    editParam.value = currentMenu.value?.id ? { parentId: currentMenu.value.id, type: currentMenu.value.type } : {};
    editFormVisible.value = true;
  };

  const editData = (row: MenuItem) => {
    editFormTitle.value = '修改菜单';
    editParam.value = { ...row };
    editFormVisible.value = true;
  };

  const deleteData = async (row: MenuItem) => {
    const result = await deleteById({ id: row.id });
    if (result) {
      Message.success('删除成功');
      await fetchData();
    } else {
      Message.error({ content: '删除失败', duration: 2 });
    }
  };

  const createResource = () => {
    resourcePanel.value?.openCreate();
  };

  const resetImportUpload = () => {
    importFileList.value = [];
    headers.value = {};
  };

  const uploadData = () => {
    resetImportUpload();
    importVisible.value = true;
  };

  const closeImportModal = () => {
    importVisible.value = false;
  };

  const exportData = async () => {
    const closeLoading = Message.loading({ content: '正在导出菜单，请稍候...', duration: 0 });
    try {
      await exportMenuJson(queryParam.value);
      Message.success('导出菜单成功');
    } catch {
      Message.error('导出菜单失败');
    } finally {
      closeLoading();
    }
  };

  const closeModal = () => {
    editFormVisible.value = false;
    editParam.value = {};
  };

  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    search: fetchData,
    upload: uploadData,
    export: exportData,
    success: fetchData,
    afterClose: closeModal,
  });

  const onSuccess = (fileItem: FileItem) => {
    const uploadResult = fileItem.response;
    if (uploadResult.code !== 200) {
      Message.error({ content: uploadResult.errorMessage, duration: 2 });
    } else {
      Message.success('导入菜单成功');
      importVisible.value = false;
      fetchData();
    }
  };

  const onUploadChange = (info: { file: FileItem }) => {
    if (info.file.status === 'done') onSuccess(info.file);
  };

  const beforeUpload = (file: File): Promise<boolean | File> => {
    return new Promise((resolve) => {
      headers.value = fileUploadHeaders();
      Modal.confirm({
        title: '上传提示',
        content: `是否确认上传【${file.name}】`,
        onOk: () => resolve(true),
        onCancel: () => resolve(false),
      });
    });
  };

  fetchData();
</script>

<style lang="less" scoped>
  .menu-admin-page {
    display: flex;
    flex: 1;
    height: 100%;
    min-height: 0;
    flex-direction: column;
  }
  // 右栏收口（无四周边框、仅左侧 1px 分割线）已统一在 master-detail.less 的
  // .master-detail__content--card 基类中，四页共用。

  .master-detail__search--type {
    padding-top: 0;

    :deep(.ant-select) {
      width: 100%;
    }
  }
</style>

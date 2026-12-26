<template>
  <div ref="masterDetailRef" class="master-detail master-detail--split">
    <aside class="master-detail__aside">
      <header class="master-detail__head">
        <div>
          <b>组织类别</b>
          <span>{{ organizationGroupData.length }} 个类别 · {{ currentOrganizationGroupName || '—' }}</span>
        </div>
        <div class="master-detail__head-actions">
          <SpATooltip title="管理组织类别">
            <button type="button" class="master-detail__icon-btn" @click="manageOrganizationGroups">
              <SpIcon name="SettingOutlined" />
            </button>
          </SpATooltip>
        </div>
      </header>
      <div class="master-detail__search">
        <SpAInputSearch v-model:value="groupKeyword" allow-clear placeholder="搜索组织类别" />
      </div>
      <div class="master-detail__tree">
        <button
          v-for="group in filteredOrganizationGroups"
          :key="group.key"
          type="button"
          class="master-detail__node master-detail__category-node"
          :class="{ 'is-current': group.key === currentOrganizationGroup }"
          :title="`${group.label}（${group.key}）`"
          @click="selectOrganizationGroup(group.key)"
        >
          <span class="master-detail__node-label">{{ group.label }}</span>
          <SpATag
            class="master-detail__category-code"
            :class="{ 'is-current-code': group.key === currentOrganizationGroup }"
            :color="group.key === currentOrganizationGroup ? 'blue' : undefined"
          >
            {{ group.key }}
          </SpATag>
        </button>
        <SpAEmpty v-if="!filteredOrganizationGroups.length" description="没有匹配的组织类别" />
      </div>
      <footer class="master-detail__foot">
        <SpAButton type="link" size="small" @click="manageOrganizationGroups">管理组织类别</SpAButton>
        <span>{{ organizationGroupData.length }} 个类别</span>
      </footer>
    </aside>
    <section class="master-detail__content master-detail__content--card">
      <header :key="currentOrganizationGroup || 'empty'" class="master-detail__content-head">
        <div class="station-category-hero">
          <div class="station-category-mark" aria-hidden="true">{{ organizationCategoryInitial }}</div>
          <div class="station-category-meta">
            <div class="station-category-title-row">
              <h3>{{ currentOrganizationGroupName || '组织类别' }}</h3>
              <SpATag class="station-category-code" color="blue">{{ currentOrganizationGroup || '-' }}</SpATag>
            </div>
            <p>{{ organizationCount }} 个组织 · 当前类别</p>
          </div>
        </div>
        <div class="organization-header-actions">
          <SpAConfigProvider
            :button="{ classes: { root: 'organization-tree-gradient-btn' }, styles: { content: { position: 'relative' } } }"
          >
            <SpAButton type="primary" @click="openTreeOrgModal">组织架构图</SpAButton>
          </SpAConfigProvider>
          <SpAButton type="primary" @click="addData">
            <template #icon><SpIcon name="PlusOutlined" /></template>
            新建组织
          </SpAButton>
        </div>
      </header>
      <div class="master-detail__content-body">
        <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
        <div class="organization-table-host">
          <SpTable
            :scrollbar="true"
            :data="tableData"
            :loading="Boolean(loading)"
            :config="tableConfig"
            :pagination="false"
            @event="handleEvent"
          />
        </div>
      </div>
    </section>
    <SpEditModal
      v-model:open="editFormVisible"
      :config="editFormConfig"
      :title="editFormTitle"
      :data="editParam"
      :internal-fields="[]"
      :custom-form-configs="[{ name: 'customDataForm', title: '组织附加信息', dataKey: 'customData' }]"
      @event="handleEvent"
    >
      <template #customDataForm="{ data, updateData, initKey }">
        <ExtendedAttributeForm :model-value="data" type="organization" :init-key="initKey" @update:model-value="updateData" />
      </template>
    </SpEditModal>
    <SpAModal
      v-model:open="treeOrgModalVisible"
      :title="`组织架构图 · ${currentOrganizationGroupName || '组织类别'}`"
      :width="1200"
      :footer="false"
      centered
      destroy-on-hidden
    >
      <div class="organization-tree-modal">
        <SpTreeOrg :title="currentOrganizationGroupName" :data="tableData" @event="handleEvent" />
      </div>
    </SpAModal>
    <canvas ref="flowCanvasRef" class="master-detail__flow-canvas" aria-hidden="true" />
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref, onMounted } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import { tree, deleteById } from '@/api/organization';
  import { list as organizationGroupList } from '@/api/organization-group';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import { useMasterDetailFlow } from '@/composables/useMasterDetailFlow';
  import jsonConfig from '@/pageconfig/organization.json';
  import { FormRecord, TableRecord } from '@/types';
  import ExtendedAttributeForm from '@/components/ExtendedAttributeForm/index.vue';
  import { resolveDependencies } from './module/data-handlers';
  import editFormJson from './module/data-config.json';

  const route = useRoute();
  const router = useRouter();
  const masterDetailRef = ref<HTMLElement>();
  const flowCanvasRef = ref<HTMLCanvasElement>();
  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新增组织');
  const editFormVisible = ref(false);
  const treeOrgModalVisible = ref(false);
  const editParam = ref({});
  const queryParam = ref({});
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };
  const tableData = ref<any[]>([]);
  const editFormConfig = ref();
  const organizationCount = computed(() => {
    let count = 0;
    const walk = (nodes: any[]) => {
      nodes.forEach((node) => {
        count += 1;
        if (node.children?.length) walk(node.children);
      });
    };
    walk(tableData.value);
    return count;
  });

  onMounted(() => {
    editFormConfig.value = resolveDependencies(editFormJson as any);
  });
  const openTreeOrgModal = () => {
    treeOrgModalVisible.value = true;
  };
  interface GroupTabOption {
    key: string;
    label: string;
  }

  const organizationGroupData = ref<GroupTabOption[]>([{ key: 'master', label: '管理员' }]);
  const currentOrganizationGroup = ref<string>();
  const currentOrganizationGroupName = ref<string>();
  const groupKeyword = ref('');
  const organizationCategoryInitial = computed(() => currentOrganizationGroupName.value?.trim().slice(0, 1) || '组');
  const filteredOrganizationGroups = computed(() => {
    const keyword = groupKeyword.value.trim().toLowerCase();
    if (!keyword) return organizationGroupData.value;
    return organizationGroupData.value.filter(
      (group) => group.label.toLowerCase().includes(keyword) || group.key.toLowerCase().includes(keyword),
    );
  });

  useMasterDetailFlow({
    containerRef: masterDetailRef,
    canvasRef: flowCanvasRef,
    activeKey: currentOrganizationGroup,
    listSource: filteredOrganizationGroups,
  });
  let fetchRequestId = 0;
  const fetchData = async () => {
    fetchRequestId += 1;
    const requestId = fetchRequestId;
    setLoading(true);
    try {
      const param = {
        ...queryParam.value,
        organizationType: currentOrganizationGroup.value,
      };
      const treeData = await tree(param);
      // 快速切换左侧类别时丢弃过期响应：否则后返回的旧类别数据会覆盖新类别
      if (requestId !== fetchRequestId) return;
      tableData.value = treeData;
    } catch {
      if (requestId === fetchRequestId) {
        Message.error('加载失败，请重试');
      }
    } finally {
      if (requestId === fetchRequestId) setLoading(false);
    }
  };
  const fetchOrganizationGroupData = async () => {
    const groupData = await organizationGroupList({ excludeCodeList: ['enterprise'] });
    if (groupData.length > 0) {
      organizationGroupData.value = groupData.map((item: { code?: string | number; name?: string }) => ({
        key: String(item.code),
        label: item.name ?? '',
      }));
      const queryGroup = typeof route.query.group === 'string' ? route.query.group : '';
      const initialGroup = organizationGroupData.value.find((group) => group.key === queryGroup) ?? organizationGroupData.value[0];
      currentOrganizationGroup.value = initialGroup.key;
      currentOrganizationGroupName.value = initialGroup.label;
    } else {
      currentOrganizationGroup.value = 'master';
      currentOrganizationGroupName.value = '管理员';
    }
    await fetchData();
  };
  fetchOrganizationGroupData();
  const selectOrganizationGroup = (key: string) => {
    if (key === currentOrganizationGroup.value) return;
    queryParam.value = {};
    currentOrganizationGroup.value = key;
    const activeGroup = organizationGroupData.value.find((item) => item.key === key);
    currentOrganizationGroupName.value = activeGroup?.label;
    router.replace({ query: { ...route.query, group: key } });
    fetchData();
  };
  const manageOrganizationGroups = () => {
    router.push('/org-permission/organization-group-management');
  };
  const addData = () => {
    editFormTitle.value = '新增组织';
    editParam.value = {
      organizationType: currentOrganizationGroup.value,
      organizationTypeName: currentOrganizationGroupName.value,
    };
    editFormVisible.value = true;
  };
  const deleteData = async (row: any) => {
    const data = await deleteById({ id: row.id });
    if (data) {
      Message.success('删除成功');
      await fetchData();
    } else {
      Message.error({
        content: '删除失败',
        duration: 2,
      });
    }
  };
  const editData = (row: any) => {
    editFormTitle.value = '修改组织';
    editParam.value = { ...row };
    editFormVisible.value = true;
  };
  const search = () => {
    fetchData();
  };
  const closeModal = () => {
    editFormVisible.value = false;
    editParam.value = {};
  };
  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    success: search,
    search,
    afterClose: closeModal,
  });
</script>

<style scoped lang="less">
  .organization-header-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .organization-tree-gradient-btn.ant-btn-primary:not([disabled]):not(.ant-btn-dangerous) {
    position: relative;
  }

  .organization-tree-gradient-btn.ant-btn-primary:not([disabled]):not(.ant-btn-dangerous)::before {
    content: '';
    background: linear-gradient(135deg, var(--sp-color-category-purple) 0%, #cb1e83 100%);
    position: absolute;
    inset: -1px;
    opacity: 1;
    transition: all 0.3s;
    border-radius: inherit;
  }

  .organization-tree-gradient-btn.ant-btn-primary:not([disabled]):not(.ant-btn-dangerous):hover::before {
    filter: brightness(1.08);
  }

  .organization-tree-modal {
    height: 68vh;
    min-height: 360px;
    padding-top: 4px;
    overflow: auto;
  }

  .organization-tree-modal :deep(.custom-tree-org) {
    height: calc(68vh - 90px);
    min-height: 360px;
  }

  .organization-table-host {
    // 主从分栏高度补全：右栏 .master-detail__content-body 已由全局 master-detail.less 约束为
    // flex:1 / min-height:0 的纵向 flex，表格沿用既有宿主在宿主内滚动，这里只对齐契约写法。
    // 不加 auto-height="container"：宿主带 15px 底部 padding，而 SpTable 容器量测不扣宿主 padding，
    // 内容多时算出的 body 高度会超出宿主可用空间 13px，形成 body 内滚 + 宿主再滚的双滚动条。
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    padding: 15px 0;
    overflow: auto;

    // PTable 未对外暴露 body 根的 class/styles 槽位；这里是 flex 容器防溢出约束，不覆盖组件内部视觉。
    :deep(.ptable-body) {
      min-width: 0;
    }
  }

  // SpQueryForm 是 Fragment 根（div.query-form + 分割线），标签上的 class 不会透传；
  // 这里限定直接子代命中其内部根，作为固定区。
  .master-detail__content-body > :deep(.query-form) {
    flex: 0 0 auto;
    min-width: 0;
  }

  .organization-data {
    padding-top: 14px;
    max-height: 500px;
    overflow-y: auto;
  }

  .organization-data-table {
    padding-top: 20px;
  }
</style>

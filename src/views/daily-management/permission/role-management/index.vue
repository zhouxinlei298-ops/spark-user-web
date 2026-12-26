<template>
  <div ref="masterDetailRef" class="master-detail master-detail--split">
    <aside class="master-detail__aside">
      <header class="master-detail__head">
        <div>
          <b>角色类别</b>
          <span>{{ roleGroupData.length }} 个类别 · {{ currentRoleGroupName || '—' }}</span>
        </div>
        <div class="master-detail__head-actions">
          <SpATooltip title="管理角色类别">
            <button type="button" class="master-detail__icon-btn" @click="manageRoleGroups">
              <SpIcon name="SettingOutlined" />
            </button>
          </SpATooltip>
        </div>
      </header>
      <div class="master-detail__search">
        <SpAInputSearch v-model:value="groupKeyword" allow-clear placeholder="搜索角色类别" />
      </div>
      <div class="master-detail__tree">
        <button
          v-for="group in filteredRoleGroups"
          :key="group.key"
          type="button"
          class="master-detail__node master-detail__category-node"
          :class="{ 'is-current': group.key === currentRoleGroup }"
          :title="`${group.label}（${group.key}）`"
          @click="selectRoleGroup(group.key)"
        >
          <span class="master-detail__node-label">{{ group.label }}</span>
          <SpATag
            class="master-detail__category-code"
            :class="{ 'is-current-code': group.key === currentRoleGroup }"
            :color="group.key === currentRoleGroup ? 'blue' : undefined"
          >
            {{ group.key }}
          </SpATag>
        </button>
        <SpAEmpty v-if="!filteredRoleGroups.length" description="没有匹配的角色类别" />
      </div>
      <footer class="master-detail__foot">
        <SpAButton type="link" size="small" @click="manageRoleGroups">管理角色类别</SpAButton>
        <span>{{ roleGroupData.length }} 个类别</span>
      </footer>
    </aside>
    <section class="master-detail__content master-detail__content--card">
      <header :key="currentRoleGroup || 'empty'" class="master-detail__content-head">
        <div class="station-category-hero">
          <div class="station-category-mark" aria-hidden="true">{{ roleCategoryInitial }}</div>
          <div class="station-category-meta">
            <div class="station-category-title-row">
              <h3>{{ currentRoleGroupName || '角色类别' }}</h3>
              <SpATag class="station-category-code" color="blue">{{ currentRoleGroup || '-' }}</SpATag>
            </div>
            <p>{{ pageTotal }} 个角色 · 当前类别</p>
          </div>
        </div>
        <SpAButton type="primary" @click="addData">
          <template #icon><SpIcon name="PlusOutlined" /></template>
          新建角色
        </SpAButton>
      </header>
      <div class="master-detail__content-body">
        <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
        <div class="role-table-host">
          <SpTable
            v-model:page-param="pageParam"
            :scrollbar="true"
            :data="tableData"
            :loading="Boolean(loading)"
            pagination
            :total="pageTotal"
            :config="tableConfig"
            @event="handleTableEvent"
          />
        </div>
      </div>
    </section>
    <SpEditModal
      v-model:open="editFormVisible"
      :title="editFormTitle"
      :data="editParam"
      :config="editFormConfig"
      :internal-fields="[]"
      :custom-form-configs="[{ name: 'customRoleForm', title: '角色附加信息', dataKey: 'customData' }]"
      @event="handleEvent"
    >
      <template #customRoleForm="{ data, updateData, initKey }">
        <ExtendedAttributeForm :model-value="data" type="role" :init-key="initKey" @update:model-value="updateData" />
      </template>
    </SpEditModal>
    <role-authority :open="roleAuthorityVisible" :data="roleAuthorityParam" @event="handleEvent" />
    <canvas ref="flowCanvasRef" class="master-detail__flow-canvas" aria-hidden="true" />
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref, onMounted } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import jsonConfig from '@/pageconfig/role.json';
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { deleteById, page } from '@/api/role';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import { list as roleGroupList } from '@/api/role-group';
  import { useMasterDetailFlow } from '@/composables/useMasterDetailFlow';
  import { resolveDependencies } from './module/data-handlers';
  import editFormJson from './module/data-config.json';
  import RoleAuthority from './module/RoleAuthority.vue';

  defineComponent({ RoleAuthority });
  const route = useRoute();
  const router = useRouter();
  const masterDetailRef = ref<HTMLElement>();
  const flowCanvasRef = ref<HTMLCanvasElement>();
  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建角色');
  const editFormVisible = ref(false);
  const roleAuthorityVisible = ref(false);
  const editParam = ref<any>({});
  const roleAuthorityParam = ref({});
  const queryParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const editFormConfig = ref();
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };

  onMounted(() => {
    editFormConfig.value = resolveDependencies(editFormJson as any);
  });

  interface GroupTabOption {
    key: string;
    label: string;
  }

  const roleGroupData = ref<GroupTabOption[]>([{ key: 'master', label: '管理员' }]);
  const currentRoleGroup = ref<string>();
  const currentRoleGroupName = ref<string>();
  const groupKeyword = ref('');
  const roleCategoryInitial = computed(() => currentRoleGroupName.value?.trim().slice(0, 1) || '角');
  const filteredRoleGroups = computed(() => {
    const keyword = groupKeyword.value.trim().toLowerCase();
    if (!keyword) return roleGroupData.value;
    return roleGroupData.value.filter((group) => group.label.toLowerCase().includes(keyword) || group.key.toLowerCase().includes(keyword));
  });

  useMasterDetailFlow({
    containerRef: masterDetailRef,
    canvasRef: flowCanvasRef,
    activeKey: currentRoleGroup,
    listSource: filteredRoleGroups,
  });

  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const fetchData = async () => {
    setLoading(true);
    const param = {
      ...queryParam.value,
      // 默认类别（default）不是真实角色 type：未选具体类别时按 2026-12-17 确认口径展示当前租户全部角色（含 type=master），
      // 避免 type=default 强筛出 0 条与首页角色统计不一致；选择具体类别时才按类别编码筛选。
      type: currentRoleGroup.value === 'default' ? undefined : currentRoleGroup.value,
    };
    const pageData = await page(pageParam.value, param);
    setLoading(false);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };
  const fetchRoleGroupData = async () => {
    const groupData = await roleGroupList({});
    if (groupData.length > 0) {
      roleGroupData.value = groupData.map((item: { code?: string | number; name?: string }) => ({
        key: String(item.code),
        label: item.name ?? '',
      }));
      const queryGroup = typeof route.query.group === 'string' ? route.query.group : '';
      const initialGroup = roleGroupData.value.find((group) => group.key === queryGroup) ?? roleGroupData.value[0];
      currentRoleGroup.value = initialGroup.key;
      currentRoleGroupName.value = initialGroup.label;
    } else {
      currentRoleGroup.value = 'master';
      currentRoleGroupName.value = '管理员';
    }
    await fetchData();
  };
  fetchRoleGroupData();
  const selectRoleGroup = (key: string) => {
    if (key === currentRoleGroup.value) return;
    // 切换 tab 时关闭 EditForm
    if (editFormVisible.value) {
      editFormVisible.value = false;
      editParam.value = null;
    }
    queryParam.value = {};
    currentRoleGroup.value = key;
    const activeGroup = roleGroupData.value.find((item) => item.key === key);
    currentRoleGroupName.value = activeGroup?.label;
    router.replace({ query: { ...route.query, group: key } });
    fetchData();
  };
  const manageRoleGroups = () => {
    router.push('/org-permission/role-group-management');
  };
  const addData = () => {
    editFormTitle.value = '新建角色';
    editParam.value = {
      type: currentRoleGroup.value,
      typeName: currentRoleGroupName.value,
    };
    editFormVisible.value = true;
  };
  const deleteData = async (row: any) => {
    const data = await deleteById({ id: row.id });
    if (data) {
      Message.success('删除角色成功');
      await fetchData();
    } else {
      Message.error({
        content: '删除角色失败',
        duration: 2,
      });
    }
  };
  const editData = (row: any) => {
    editFormTitle.value = '修改角色';
    // 创建新对象引用，确保 watch 能检测到变化
    editParam.value = { ...row };
    editFormVisible.value = true;
  };
  const search = () => {
    fetchData();
  };
  const handleRoleAuthority = (row: any) => {
    roleAuthorityParam.value = row;
    roleAuthorityVisible.value = true;
  };
  const closeRoleAuthority = () => {
    roleAuthorityParam.value = {};
    roleAuthorityVisible.value = false;
  };
  const closeModal = () => {
    editFormVisible.value = false;
    editParam.value = null;
  };
  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    success: search,
    search,
    afterClose: closeModal,
    handleRoleAuthority,
    closeRoleAuthority,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    success: search,
    search: fetchData,
    afterClose: closeModal,
    handleRoleAuthority,
    closeRoleAuthority,
  });
</script>

<style scoped lang="less">
  // 主从分栏高度补全：右栏 .master-detail__content-body 已由全局 master-detail.less 约束为
  // flex:1 / min-height:0 的纵向 flex，这里只补缺失部分——查询表单固定、表格宿主吃剩余高度后在宿主内滚动。
  // 不加 auto-height="container"：全局样式在视口 < 992px 时把 .master-detail 设为 flex:none（内容自然高度），
  // 届时宿主高度由内容决定，SpTable 的容器量测会逐帧把 body 压到 120px 下限。
  .master-detail__content-body > :deep(.query-form) {
    flex: 0 0 auto;
    min-width: 0;
  }

  .role-table-host {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    // 表格在宿主内滚动；矮视口下分页器不越过右栏底边。
    overflow: auto;

    // PTable 未对外暴露 body 根的 class/styles 槽位；这里是 flex 容器防溢出约束，不覆盖组件内部视觉。
    :deep(.ptable-body) {
      min-width: 0;
    }
  }
</style>

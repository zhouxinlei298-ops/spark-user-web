<template>
  <div class="scope-catalog-page">
    <SpAlert
      type="info"
      class="catalog-alert"
      title="全局 Scope 目录定义平台可用权限范围。OIDC 标准 Scope（系统锁定）不可修改，可新增自定义 Scope 并配置授权确认行为。"
    />
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
    <div class="scope-catalog-table">
      <SpTable
        v-model:page-param="pageParam"
        :scrollbar="true"
        auto-height="container"
        :data="tableData"
        :loading="Boolean(loading)"
        pagination
        :total="pageTotal"
        :config="tableConfig"
        @event="handleTableEvent"
      >
        <template #scopeType="{ record }">
          <SpATag v-if="record.scopeType === 'STANDARD'" color="blue">标准</SpATag>
          <SpATag v-else color="orange">自定义</SpATag>
        </template>
        <template #consentRequired="{ record }">
          <SpATag v-if="record.consentRequired" color="red">强制确认</SpATag>
          <SpATag v-else color="default">可自动授权</SpATag>
        </template>
        <template #displayOnConsent="{ record }">
          <SpATag v-if="record.displayOnConsent" color="blue">显示</SpATag>
          <SpATag v-else color="default">隐藏</SpATag>
        </template>
        <template #discoveryEnabled="{ record }">
          <SpATag v-if="record.discoveryEnabled" color="success">已发布</SpATag>
          <SpATag v-else color="default">未发布</SpATag>
        </template>
        <template #operation="{ record }">
          <SpASpace :size="4">
            <SpATooltip v-if="record.isSystemLocked" title="OIDC 标准 Scope 由系统维护，不可修改">
              <SpATag color="default" bordered>
                <template #icon><SpIcon name="icon-lock" /></template>
                系统锁定
              </SpATag>
            </SpATooltip>
            <SpAButton type="primary" size="small" class="claim-mapper-button" @click="openMapper(record as any)">
              <template #icon><SpIcon name="BranchesOutlined" /></template>
              声明映射
            </SpAButton>
            <template v-if="!record.isSystemLocked">
              <SpAButton color="primary" variant="text" size="small" @click="editData(record as any)">编辑</SpAButton>
              <SpAPopconfirm
                title="确定删除该自定义 Scope？已关联此 Scope 的应用将无法再申请。"
                :ok-button-props="DANGER_OK_BUTTON_PROPS"
                ok-text="删除"
                @confirm="deleteData(record as any)"
              >
                <SpAButton type="text" danger size="small">删除</SpAButton>
              </SpAPopconfirm>
            </template>
          </SpASpace>
        </template>
      </SpTable>
    </div>
    <CreateOauthScope :open="editFormVisible" :data="editParam" @event="handleEvent" />
    <ScopeClaimMapperDrawer :open="mapperDrawerVisible" :scope-code="mapperScopeCode" @event="handleMapperDrawerEvent" />
  </div>
</template>

<script lang="ts" setup>
  import jsonConfig from '@/pageconfig/oauth-scope.json';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { PageParam } from '@/types/global';
  import { TableRecord, FormRecord } from '@/types';
  import { deleteById, page } from '@/api/oauth-scope';
  import { message as Message } from 'antdv-next';

  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import CreateOauthScope from './module/CreateOauthScope.vue';
  import ScopeClaimMapperDrawer from './module/ScopeClaimMapperDrawer.vue';

  defineComponent({ CreateOauthScope, ScopeClaimMapperDrawer });
  const { loading, setLoading } = useLoading(true);
  const editFormVisible = ref(false);
  const editParam = ref<any>({});
  const mapperDrawerVisible = ref(false);
  const mapperScopeCode = ref('');
  const queryParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };
  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const fetchData = async () => {
    setLoading(true);
    const pageData = await page(pageParam.value, queryParam.value);
    setLoading(false);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };
  fetchData();
  const addData = () => {
    editParam.value = {};
    editFormVisible.value = true;
  };
  const editData = (row: any) => {
    editParam.value = { ...row };
    editFormVisible.value = true;
  };
  const deleteData = async (row: any) => {
    const data = await deleteById({ id: row.id });
    if (data) {
      Message.success('删除成功');
      await fetchData();
    } else {
      Message.error({ content: '删除失败', duration: 2 });
    }
  };
  const search = () => {
    fetchData();
  };
  const closeModal = () => {
    if (editFormVisible.value) {
      editFormVisible.value = false;
    }
  };
  const openMapper = (row: any) => {
    mapperScopeCode.value = row.scopeCode;
    mapperDrawerVisible.value = true;
  };
  const closeMapperDrawer = () => {
    mapperDrawerVisible.value = false;
  };
  const handleEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    success: search,
    search,
    close: closeModal,
  });

  const handleMapperDrawerEvent = useEventHandle({
    close: closeMapperDrawer,
  });

  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    success: search,
    search: fetchData,
    close: closeModal,
  });
</script>

<style scoped lang="less">
  // 列表页高度契约：页面根填满 Card body，查询/alert 固定，表格宿主吃剩余高度；
  // SpTable 用容器量测（auto-height="container"），禁止 calc(100vh - ...) 视口公式。
  .scope-catalog-page {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  .catalog-alert {
    flex: 0 0 auto;
    margin-bottom: 12px;
  }

  // SpQueryForm 是多根组件，写在它上的 class 不会生效；用限定直接子代的写法命中组件内部那一层。
  .scope-catalog-page > :deep(.query-form) {
    flex: 0 0 auto;
    min-width: 0;
  }

  .scope-catalog-table {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    // 矮视口下 PTable 容器量测会回退窗口公式（组件库 clamp 修复待发版），
    // 保留宿主滚动入口兜底，分页器不越过卡片底边。
    overflow: auto;

    // PTable 未对外暴露 body 根的 class/styles 槽位；此处的 min-width:0 是 flex 容器防溢出约束，
    // 不是覆盖组件内部视觉。待组件库补槽位后再迁移。
    :deep(.ptable-body) {
      min-width: 0;
    }
  }

  .claim-mapper-button {
    font-weight: 600;
    box-shadow: 0 2px 8px var(--sp-primary-alpha-20);
  }
</style>

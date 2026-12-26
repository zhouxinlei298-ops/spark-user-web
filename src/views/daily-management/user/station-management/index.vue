<template>
  <div ref="masterDetailRef" class="master-detail master-detail--split station-management">
    <aside class="master-detail__aside">
      <header class="master-detail__head">
        <div>
          <b>岗位类别</b>
          <span>{{ stationGroupData.length }} 个类别 · {{ currentStationGroupName || '—' }}</span>
        </div>
        <div class="master-detail__head-actions">
          <SpATooltip title="管理岗位类别">
            <button type="button" class="master-detail__icon-btn" @click="manageStationGroups">
              <SpIcon name="SettingOutlined" />
            </button>
          </SpATooltip>
        </div>
      </header>
      <div class="master-detail__search">
        <SpAInputSearch v-model:value="groupKeyword" allow-clear placeholder="搜索岗位类别" />
      </div>
      <div class="master-detail__tree">
        <button
          v-for="group in filteredStationGroups"
          :key="group.key"
          type="button"
          class="master-detail__node master-detail__category-node"
          :class="{ 'is-current': group.key === currentStationGroup }"
          :title="`${group.label}（${group.key}）`"
          @click="selectStationGroup(group.key)"
        >
          <span class="master-detail__node-label">{{ group.label }}</span>
          <SpATag
            class="master-detail__category-code"
            :class="{ 'is-current-code': group.key === currentStationGroup }"
            :color="group.key === currentStationGroup ? 'blue' : undefined"
          >
            {{ group.key }}
          </SpATag>
        </button>
        <SpAEmpty v-if="!filteredStationGroups.length" description="没有匹配的岗位类别" />
      </div>
      <footer class="master-detail__foot">
        <SpAButton type="link" size="small" @click="manageStationGroups">管理岗位类别</SpAButton>
        <span>{{ stationGroupData.length }} 个类别</span>
      </footer>
    </aside>
    <section class="master-detail__content master-detail__content--card">
      <header :key="currentStationGroup || 'empty'" class="master-detail__content-head">
        <div class="station-category-hero">
          <div class="station-category-mark" aria-hidden="true">{{ categoryInitial }}</div>
          <div class="station-category-meta">
            <div class="station-category-title-row">
              <h3>{{ currentStationGroupName || '岗位类别' }}</h3>
              <SpATag class="station-category-code" color="blue">{{ currentStationGroup || '-' }}</SpATag>
            </div>
            <p>{{ pageTotal }} 个岗位 · 当前类别</p>
          </div>
        </div>
        <SpAButton type="primary" @click="addData">
          <template #icon><SpIcon name="PlusOutlined" /></template>
          新建岗位
        </SpAButton>
      </header>
      <div class="master-detail__content-body">
        <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
        <div class="station-table-host">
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
    <canvas ref="flowCanvasRef" class="master-detail__flow-canvas" aria-hidden="true"></canvas>
    <SpEditModal
      v-model:open="editFormVisible"
      :title="editFormTitle"
      :data="editParam"
      :config="editFormConfig"
      :internal-fields="[]"
      :custom-form-configs="[{ name: 'customStationForm', title: '岗位附加信息', dataKey: 'customData' }]"
      @event="handleEvent"
    >
      <template #customStationForm="{ data, updateData, initKey }">
        <ExtendedAttributeForm :model-value="data" type="station" :init-key="initKey" @update:model-value="updateData" />
      </template>
    </SpEditModal>
  </div>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import jsonConfig from '@/pageconfig/station.json';
  import { FormRecord, TableRecord } from '@/types';
  import { PageParam } from '@/types/global';
  import { deleteById, page } from '@/api/station';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import { list as stationGroupList } from '@/api/station-group';
  import { useMasterDetailFlow } from '@/composables/useMasterDetailFlow';
  import { resolveDependencies } from './module/data-handlers';
  import editFormJson from './module/data-config.json';

  const route = useRoute();
  const router = useRouter();
  const masterDetailRef = ref<HTMLElement>();
  const flowCanvasRef = ref<HTMLCanvasElement>();
  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建岗位');
  const editFormVisible = ref(false);
  const editParam = ref<any>({});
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

  const stationGroupData = ref<GroupTabOption[]>([{ key: 'master', label: '管理员' }]);
  const currentStationGroup = ref<string>();
  const currentStationGroupName = ref<string>();
  const groupKeyword = ref('');
  const categoryInitial = computed(() => currentStationGroupName.value?.trim().slice(0, 1) || '岗');
  const filteredStationGroups = computed(() => {
    const keyword = groupKeyword.value.trim().toLowerCase();
    if (!keyword) return stationGroupData.value;
    return stationGroupData.value.filter(
      (group) => group.label.toLowerCase().includes(keyword) || group.key.toLowerCase().includes(keyword),
    );
  });

  useMasterDetailFlow({
    containerRef: masterDetailRef,
    canvasRef: flowCanvasRef,
    activeKey: currentStationGroup,
    listSource: filteredStationGroups,
  });

  const tableData = ref<any[]>([]);
  const pageTotal = ref<number>(0);
  const fetchData = async () => {
    setLoading(true);
    const param = {
      ...queryParam.value,
      type: currentStationGroup.value,
    };
    const pageData = await page(pageParam.value, param);
    setLoading(false);
    tableData.value = pageData.records;
    pageTotal.value = Number.parseInt(pageData.total, 10);
  };
  const fetchStationGroupData = async () => {
    const groupData = await stationGroupList({});
    if (groupData.length > 0) {
      stationGroupData.value = groupData.map((item: { code?: string | number; name?: string }) => ({
        key: String(item.code),
        label: item.name ?? '',
      }));
      const queryGroup = typeof route.query.group === 'string' ? route.query.group : '';
      const initialGroup = stationGroupData.value.find((group) => group.key === queryGroup) ?? stationGroupData.value[0];
      currentStationGroup.value = initialGroup.key;
      currentStationGroupName.value = initialGroup.label;
    } else {
      currentStationGroup.value = 'master';
      currentStationGroupName.value = '管理员';
    }
    await fetchData();
  };
  fetchStationGroupData();

  // 左类别 + 右数据：切换类别写入 query.group，刷新/深链保持一致（P1-5b 岗位管理试点）。
  const selectStationGroup = (key: string) => {
    if (key === currentStationGroup.value) return;
    queryParam.value = {};
    currentStationGroup.value = key;
    const activeGroup = stationGroupData.value.find((item) => item.key === key);
    currentStationGroupName.value = activeGroup?.label;
    router.replace({ query: { ...route.query, group: key } });
    fetchData();
  };
  const manageStationGroups = () => {
    router.push('/org-permission/station-group-management');
  };
  const addData = () => {
    editFormTitle.value = '新建岗位';
    editParam.value = {
      type: currentStationGroup.value,
      typeName: currentStationGroupName.value,
    };
    editFormVisible.value = true;
  };
  const deleteData = async (row: any) => {
    const data = await deleteById({ id: row.id });
    if (data) {
      Message.success('删除岗位成功');
      await fetchData();
    } else {
      Message.error({
        content: '删除岗位失败',
        duration: 2,
      });
    }
  };
  const editData = (row: any) => {
    editFormTitle.value = '修改岗位';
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

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    success: search,
    search: fetchData,
    afterClose: closeModal,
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

  .station-table-host {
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

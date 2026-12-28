<template>
  <div class="card-wrap-div">
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
    <div class="station-group-grid">
      <SpARow :gutter="[12, 12]">
        <SpACol :span="6">
          <SpMetaCard :show-actions="false" @click="addData">
            <SpAResult class="station-group-create-card" title="新建岗位类别" style="height: 162px; border-radius: 4px">
              <template #icon>
                <span class="create-plus-badge"><SpIcon name="icon-plus" /></span>
              </template>
            </SpAResult>
          </SpMetaCard>
        </SpACol>
        <SpACol v-for="item in tableData" :key="item.id" :span="6">
          <SpMetaCard
            :meta="{
              title: item.name,
              icon: { type: 'iconfont', icon: 'icon-category', size: 20 },
              status: item.status,
              statusName: item.statusName,
              showStatusIcon: true,
              height: '162px',
              descriptions: [
                { label: '类别编码', value: item.code },
                { label: '岗位数量', value: item.count },
              ],
            }"
            @edit="editData(item)"
            @delete="deleteData(item)"
          />
        </SpACol>
      </SpARow>
    </div>
    <div class="global-table-pagination">
      <SpAPagination
        :current="pageParam.current"
        :page-size="pageParam.size"
        :total="pageTotal"
        :show-total="(total: number) => `共 ${total} 条`"
        @change="pageCurrentChange"
      />
    </div>
    <SpEditModal v-model:open="editFormVisible" :title="editFormTitle" :data="editParam" :config="editFormConfig" @event="handleEvent" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted } from 'vue';
  import { FormRecord } from '@/types';
  import { deleteById, page } from '@/api/station-group';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading, SpMetaCard } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/station-group.json';
  import { PageParam } from '@/types/global';
  import { resolveDependencies } from './module/data-handlers';
  import editFormJson from './module/data-config.json';

  const { setLoading } = useLoading(true);
  const editFormTitle = ref('新建岗位类别');
  const editFormVisible = ref(false);
  const editParam = ref({});
  const queryParam = ref({});
  const pageParam = ref<PageParam>({ current: 1, size: 7 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  const editFormConfig = ref();

  onMounted(() => {
    editFormConfig.value = resolveDependencies(editFormJson as any);
  });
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

  const pageCurrentChange = (current: number) => {
    pageParam.value.current = current;
    fetchData();
  };

  const addData = () => {
    editFormTitle.value = '新建岗位类别';
    editParam.value = {};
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
    editFormTitle.value = '修改岗位类别';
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
  // 列表页高度契约（卡片网格页）：页面根填满 Card body，查询表单与分页器固定，卡片网格区吃剩余高度并自行滚动。
  // 不再用 calc(100vh - ...) 视口公式：公式算不进导航、标签页与卡片内边距，矮视口会溢出。
  .card-wrap-div {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }

  // SpQueryForm 是多根组件（表单 + 末尾一条分隔线），写在它上的 class 不会生效，这里限定直接子代命中其内部根。
  .card-wrap-div > :deep(.query-form),
  .card-wrap-div > :deep(.ant-divider) {
    flex: 0 0 auto;
    min-width: 0;
  }

  .card-wrap-div > .global-table-pagination {
    flex: 0 0 auto;
  }

  // 卡片网格区吃剩余高度；矮视口下在区内滚动，分页器不越过卡片底边。
  .station-group-grid {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    padding-bottom: 10px;
    overflow-y: auto;
  }

  .station-group-create-card {
    :deep(.ant-result-title) {
      font-size: 16px;
      line-height: 24px;
    }
  }
</style>

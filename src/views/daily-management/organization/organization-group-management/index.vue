<template>
  <div class="card-wrap-div">
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
    <div class="organization-group-grid">
      <SpARow :gutter="12">
        <SpACol :span="6">
          <SpMetaCard :show-actions="false" @click="addData">
            <SpAResult title="新建组织类别" class="organization-group-create">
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
                { label: '组织数量', value: item.count },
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
  import { deleteById, page } from '@/api/organization-group';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading, SpMetaCard } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/organization-group.json';
  import { PageParam } from '@/types/global';
  import { resolveDependencies } from './module/data-handlers';
  import editFormJson from './module/data-config.json';

  const { setLoading } = useLoading(true);
  const editFormTitle = ref('新建组织类别');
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
    editFormTitle.value = '新建组织类别';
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
    editFormTitle.value = '修改组织类别';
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
  .organization-group-grid {
    padding-bottom: 10px;
  }

  .organization-group-create {
    height: 162px;
    border-radius: var(--sp-border-radius-block);
  }

  .card-wrap-div {
    height: calc(100vh - 30vh);
    overflow-y: auto;
    overflow-x: hidden;
  }
</style>

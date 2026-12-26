<template>
  <div class="cache-page">
    <SpQueryForm v-model="queryParam" :config="queryFormConfig" @event="handleEvent" />
    <div class="cache-table">
      <SpTable
        v-model:page-param="pageParam"
        :scrollbar="true"
        auto-height="container"
        :data="tableData"
        pagination
        :total="pageTotal"
        :loading="Boolean(loading)"
        :config="tableConfig"
        @event="handleTableEvent"
      >
        <template #expire="{ record }">
          {{ formatExpire(record.expire) }}
        </template>
      </SpTable>
    </div>
    <SpAModal
      v-model:open="clearCacheVisible"
      title="清理缓存"
      ok-text="清理"
      :confirm-loading="clearCacheLoading"
      unmount-on-close
      @ok="handleClearCacheBeforeOk"
      @cancel="closeClearCacheModal"
    >
      <SpAForm ref="clearCacheFormRef" :model="clearCacheForm" layout="vertical">
        <SpAFormItem name="key" label="缓存key" required :rules="[{ required: true, message: '请输入缓存key' }]">
          <SpAInput v-model:value="clearCacheForm.key" allow-clear placeholder="请输入缓存key，支持模糊清理" />
          <!-- AntDV 中 #help 的优先级高于校验错误文案，会把「请输入缓存key」盖掉；常驻提示应使用 #extra。 -->
          <template #extra>系统会清理包含该 key 的缓存。</template>
        </SpAFormItem>
      </SpAForm>
    </SpAModal>
  </div>
</template>

<script setup lang="ts">
  import { reactive, ref } from 'vue';
  import { FormRecord, TableRecord } from '@/types';
  import { page, deleteById, clearByKey } from '@/api/cache';
  import { message as Message } from 'antdv-next';
  import type { FormInstance } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import jsonConfig from '@/pageconfig/cache.json';
  import { PageParam } from '@/types/global';

  const { loading, setLoading } = useLoading(true);
  const queryParam = ref({});
  const clearCacheVisible = ref(false);
  const clearCacheLoading = ref(false);
  const clearCacheFormRef = ref<FormInstance>();
  const clearCacheForm = reactive({
    key: '',
  });
  const pageParam = ref<PageParam>({ current: 1, size: 10 });
  const queryFormConfig = jsonConfig.queryForm as unknown as FormRecord;
  // JSON 配置里的字符串字面量会被推断成 string（如 align: "center"），与 TableRecord 的联合类型不一致，
  // 与上面 queryFormConfig 一样在这里显式收敛成契约类型。
  const tableConfig = jsonConfig.tableConfig as unknown as TableRecord;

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
  const deleteData = async (row: any) => {
    const data = await deleteById({ key: row.key });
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
  const openClearCacheModal = () => {
    clearCacheForm.key = '';
    clearCacheVisible.value = true;
  };
  const closeClearCacheModal = () => {
    clearCacheVisible.value = false;
    clearCacheForm.key = '';
    clearCacheFormRef.value?.clearValidate();
  };
  const handleClearCacheBeforeOk = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 必须用 try/catch 判断校验失败，不能以返回值真假作判断。
    try {
      await clearCacheFormRef.value?.validate();
    } catch {
      return;
    }
    clearCacheLoading.value = true;
    try {
      const clearCount = await clearByKey({ key: clearCacheForm.key.trim() });
      Message.success(`本次共清理掉 ${clearCount} 条数据`);
      closeClearCacheModal();
      await fetchData();
    } catch {
      Message.error({
        content: '清理失败',
        duration: 2,
      });
    } finally {
      clearCacheLoading.value = false;
    }
  };
  const search = () => {
    fetchData();
  };
  const formatExpire = (expire?: number | null) => {
    if (expire === null || expire === undefined) return '-';
    return expire === -1 ? '不过期' : `${expire} 秒`;
  };
  const handleEvent = useEventHandle({
    delete: deleteData,
    clearCache: openClearCacheModal,
    search,
  });

  // PTable 分页与刷新走纯查询（保留当前页），查询表单的查询按钮走 search（重置到第 1 页）
  const handleTableEvent = useEventHandle({
    delete: deleteData,
    clearCache: openClearCacheModal,
    search: fetchData,
  });
</script>

<style scoped lang="less">
  // 列表页高度契约：页面根填满 Card body，查询表单固定，表格宿主吃剩余高度；
  // SpTable 用容器量测（auto-height="container"），禁止 calc(100vh - ...) 视口公式。
  .cache-page {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-width: 0;
    min-height: 0;

    // SpQueryForm 是 Fragment 根（div.query-form + Divider），class 不透传，用限定直接子代声明固定区。
    > :deep(.query-form) {
      flex: 0 0 auto;
      min-width: 0;
    }
  }

  .cache-table {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    // 矮视口下容器量测会回退窗口公式，保留宿主滚动入口兜底，分页器不越过卡片底边。
    overflow: auto;

    // PTable 未对外暴露 body 根的 class/styles 槽位；这里是 flex 容器防溢出约束，不覆盖组件内部视觉。
    :deep(.ptable-body) {
      min-width: 0;
    }
  }
</style>

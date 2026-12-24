<template>
  <div class="dict-management">
    <SpACard class="dict-panel" :styles="{ header: headerStyle, body: bodyStyle }">
      <template #title>
        <div class="dict-panel__title">
          <SpIcon type="iconfont" icon="icon-dictionary" :size="18" />
          <span>数据词典</span>
        </div>
      </template>
      <template #extra>
        <SpASpace>
          <SpATypographyText type="secondary">字典类型与字典项为「一对多」；可按数据编码、数据名称、类型与状态筛选</SpATypographyText>
          <SpAButton @click="categoryManagerVisible = true">
            <template #icon><SpIcon icon="icon-storage" type="iconfont" /></template>
            类型管理
          </SpAButton>
        </SpASpace>
      </template>

      <SpQueryForm :key="formKey" v-model="queryParam" :config="queryFormConfig" reset-trigger-search @event="handleQueryEvent" />

      <div class="dict-table-wrap">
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
          <!-- 类型列：名称 + 编码，点击即按该类型筛选（等于从"词典"钻进单类型视图） -->
          <template #dataType="{ record }">
            <span class="type-cell" :title="`按「${typeName(record)}」筛选`" @click="filterByType(record.dataType)">
              <span class="type-cell__name">{{ typeName(record) }}</span>
              <span class="type-cell__code">{{ record.dataType }}</span>
            </span>
          </template>
        </SpTable>
      </div>

      <SpEditModal
        v-model:open="editFormVisible"
        :title="editFormTitle"
        :data="editParam"
        :config="editFormConfig"
        @event="handleTableEvent"
      />
    </SpACard>

    <BatchDictEdit v-model:open="batchEditVisible" :title="batchEditTitle" :category="currentCategory" @success="refreshAfterMutation" />
    <CategoryManagerDrawer v-model:open="categoryManagerVisible" @changed="onCategoryChanged" />
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import type { FormRecord, TableRecord } from '@/types';
  import type { PageParam } from '@/types/global';
  import jsonConfig from '@/pageconfig/dict.json';

  import { deleteDict, dictCategoryList, pageDict } from '@/api/dict';
  import type { DictCategory } from '@/api/dict';
  import dictEditConfig from './module/data-config.json';
  import BatchDictEdit from './module/BatchDictEdit.vue';
  import CategoryManagerDrawer from './module/CategoryManagerDrawer.vue';

  const { loading, setLoading } = useLoading(true);

  const tableData = ref<any[]>([]);
  const pageTotal = ref(0);
  const pageParam = ref<PageParam>({ current: 1, size: 20 });
  const queryParam = ref<Record<string, any>>({});
  /** 程序化改写查询条件（如点类型列钻取）时靠它重建 SpQueryForm：组件不做外部 → 内部反向同步 */
  const formKey = ref(0);

  const categories = ref<any[]>([]);
  const categoryManagerVisible = ref(false);

  const headerStyle = ref({ height: '56px', border: 0, flex: '0 0 auto' });
  const bodyStyle = computed(() => ({
    flex: '1 1 0',
    minHeight: '0',
    padding: '0 20px 20px 20px',
    overflow: 'hidden' as const,
    display: 'flex',
    flexDirection: 'column' as const,
  }));

  const { tableConfig } = jsonConfig as unknown as { tableConfig: TableRecord };

  /** 「全部类型」用显式标记：否则会和「未选择/重置后的空值」混在一起，无法区分用户意图 */
  const ALL_TYPES = '__all__';

  /** 类型下拉：全部类型 + 已加载的字典类型（运行时注入，配置里只留空壳） */
  const categoryOptions = computed(() => [
    { key: ALL_TYPES, label: '全部类型', value: ALL_TYPES },
    ...categories.value.map((item: any) => ({ key: item.code, label: `${item.name}（${item.code}）`, value: item.code })),
  ]);

  const queryFormConfig = computed<FormRecord>(() => {
    const base = jsonConfig.queryForm as unknown as FormRecord;
    return {
      ...base,
      fieldList: base.fieldList.map((field: any) =>
        field.fieldCode === 'dataType' ? { ...field, datasource: { type: 'local', multiple: false, data: categoryOptions.value } } : field,
      ),
    };
  });

  /** 类型编码 → 类型名称：分页接口的 dataTypeName 未回填，用已加载的类型列表补全展示 */
  const categoryNameMap = computed(() => {
    const map: Record<string, string> = {};
    categories.value.forEach((item: any) => {
      map[item.code] = item.name;
    });
    return map;
  });
  const typeName = (record: any) => categoryNameMap.value[record.dataType] || record.dataTypeName || record.dataType || '-';

  const currentCategory = computed<DictCategory>(() => {
    const { dataType } = queryParam.value;
    return categories.value.find((item: any) => item.code === dataType) || {};
  });
  const batchEditVisible = ref(false);
  const batchEditTitle = computed(() => `批量新建字典项【${currentCategory.value.name || '未选择类型'}】`);

  const editFormVisible = ref(false);
  const editFormTitle = ref('新建字典项');
  const editParam = ref<Record<string, unknown>>({});
  const editFormConfig = dictEditConfig as unknown as FormRecord;

  // ===== 数据 =====
  const buildQuery = () => {
    const { dataCode, dataName, dataType, status } = queryParam.value;
    const normalizedStatus = status === undefined || status === null || status === '' ? undefined : status === 'true' || status === true;
    return {
      dataCode: dataCode || undefined,
      dataName: dataName || undefined,
      // 仅当用户显式选「全部类型」时才跨类型查询
      dataType: dataType === ALL_TYPES ? undefined : dataType || undefined,
      status: normalizedStatus,
    };
  };

  /** 未选择类型时落到第一条（首屏/重置后），避免默认把全量字典项都拉出来 */
  const applyDefaultType = () => {
    if (!queryParam.value.dataType && categories.value.length) {
      queryParam.value = { ...queryParam.value, dataType: categories.value[0].code };
      formKey.value += 1;
    }
  };

  const getDictList = async () => {
    setLoading(true);
    try {
      const res = await pageDict(pageParam.value, buildQuery());
      tableData.value = res.records || [];
      pageTotal.value = Number.parseInt(String(res.total ?? 0), 10) || 0;
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    categories.value = (await dictCategoryList({})) || [];
  };

  const onCategoryChanged = async () => {
    await loadCategories();
    // 类型被改名/删除后，筛选项可能失效：保留仍存在的选择，否则回到「全部类型」
    if (queryParam.value.dataType !== ALL_TYPES && !categories.value.some((item: any) => item.code === queryParam.value.dataType)) {
      queryParam.value = { ...queryParam.value, dataType: '' };
      formKey.value += 1;
    }
    applyDefaultType();
  };

  /** 点类型列 → 按该类型筛选（并重建表单同步 UI） */
  const filterByType = (dataType: string) => {
    if (!dataType) {
      return;
    }
    queryParam.value = { ...queryParam.value, dataType };
    formKey.value += 1;
    pageParam.value.current = 1;
    getDictList();
  };

  const refreshAfterMutation = async () => {
    await getDictList();
    const maxPage = Math.max(1, Math.ceil(pageTotal.value / (pageParam.value.size || 20)));
    if (pageParam.value.current > maxPage) {
      pageParam.value.current = maxPage;
      await getDictList();
    }
  };

  // ===== 事件 =====
  const handleQueryEvent = useEventHandle({
    search: () => {
      pageParam.value.current = 1;
      // 重置后 type 为空 → 回到默认类型（否则点一下重置就变成全量 110 条）
      applyDefaultType();
      return getDictList();
    },
  });

  const addData = () => {
    const category = currentCategory.value;
    if (!category?.code) {
      Message.warning('请先在筛选里选择具体类型，再新增字典项');
      return;
    }
    batchEditVisible.value = true;
  };

  const deleteData = async (row: any) => {
    const data = await deleteDict({ id: row.id });
    if (data) {
      Message.success('删除成功');
      await refreshAfterMutation();
    } else {
      Message.error('删除失败');
    }
  };

  const editData = (row: any) => {
    editFormTitle.value = `修改字典项【${row.dataTypeName || row.dataType || ''}】`;
    editParam.value = { ...row };
    editFormVisible.value = true;
  };

  const handleTableEvent = useEventHandle({
    add: addData,
    delete: deleteData,
    edit: editData,
    success: refreshAfterMutation,
    search: getDictList,
    afterClose: () => {
      editFormVisible.value = false;
      editParam.value = {};
    },
  });

  // 首屏：先取类型列表，落上默认类型再查（否则会先用空条件拉一次全量 110 条）
  const bootstrap = async () => {
    await loadCategories();
    applyDefaultType();
    await getDictList();
  };
  bootstrap();
</script>

<style lang="less" scoped>
  .dict-management {
    // 内容区（.sp-layout__container）是带 15px 内边距的滚动容器，页脚固定排在它下方。
    // 页面容器（page-layout 的无卡片形态，SpPageCard plain）是 position: relative，这里用绝对定位撑满它（= 内容区内容盒高度），不按 100vh 猜高度。
    position: absolute;
    inset: 0;
    min-height: 420px;
  }

  .dict-panel {
    height: 100%;
    display: flex;
    flex-direction: column;
    border-radius: 4px;
    overflow: hidden;
    background: var(--sp-color-surface-container);
  }

  .dict-panel__title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 500;
  }

  .dict-table-wrap {
    flex: 1 1 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  // 类型列：名称 + 编码，点击钻取到该类型
  .type-cell {
    display: flex;
    flex-direction: column;
    min-width: 0;
    cursor: pointer;

    &__name {
      overflow: hidden;
      color: var(--sp-color-text-primary);
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &__code {
      overflow: hidden;
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    &:hover &__name {
      color: rgb(var(--sp-primary-rgb-6));
    }
  }
</style>

<template>
  <div class="menu-res-panel">
    <div class="master-detail__res-table">
      <div class="master-detail__res-head">
        <SpASegmented v-model:value="typeFilter" :options="typeOptions" />
        <SpAInputSearch v-model:value="keyword" allow-clear placeholder="搜索资源编码 / 名称 / 路径" />
      </div>
      <div class="master-detail__res-body">
        <SpATable
          row-key="id"
          size="middle"
          :loading="loading"
          :columns="columns"
          :data-source="filteredResources"
          :scroll="{ x: 720 }"
          :pagination="filteredResources.length > 10 ? { pageSize: 10, showSizeChanger: true, pageSizeOptions: [10, 20, 30] } : false"
        >
          <template #bodyCell="{ record, column }">
            <template v-if="column.key === 'name'">
              <b>{{ record.name || '-' }}</b>
              <span class="master-detail__subline">{{ record.code || '-' }}</span>
            </template>
            <template v-else-if="column.key === 'type'">
              <SpATag v-if="record.type === 'button'" color="purple">按钮</SpATag>
              <SpATag v-else-if="record.type === 'api'" color="cyan">接口</SpATag>
              <SpATag v-else>{{ record.typeName || record.type || '-' }}</SpATag>
            </template>
            <template v-else-if="column.key === 'path'">
              <span v-if="record.type === 'api'" class="master-detail__api">
                <i class="master-detail__method" :class="methodClass(record)">{{ methodLabel(record) }}</i>
                <code>{{ methodPath(record) }}</code>
              </span>
              <code v-else class="master-detail__inline-code">—</code>
            </template>
            <template v-else-if="column.key === 'status'">
              <SpATag v-if="record.status === true" color="success">启用</SpATag>
              <SpATag v-else-if="record.status === false">停用</SpATag>
              <span v-else>-</span>
            </template>
            <template v-else-if="column.key === 'actions'">
              <div class="master-detail__ops">
                <SpAButton type="link" size="small" @click="editResource(record)">编辑</SpAButton>
                <SpAPopconfirm
                  title="确定删除该资源？"
                  :ok-button-props="DANGER_OK_BUTTON_PROPS"
                  ok-text="删除"
                  @confirm="deleteResource(record)"
                >
                  <SpAButton type="link" size="small" danger>删除</SpAButton>
                </SpAPopconfirm>
              </div>
            </template>
          </template>
        </SpATable>
      </div>
    </div>

    <SpEditModal v-model:open="editFormVisible" :title="editFormTitle" :data="editParam" :config="editFormConfig" @event="handleEvent" />
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref, watch } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { deleteById, list } from '@/api/resource';
  import { message as Message } from 'antdv-next';
  import { useEventHandle, useLoading } from '@sparkzxl/ui-components';
  import editFormJson from './menu-resource-data-config.json';
  import { resolveDependencies } from './menu-resource-data-handlers';

  interface Props {
    menuId?: string | number;
    menuLabel?: string;
  }

  const props = withDefaults(defineProps<Props>(), {
    menuId: undefined,
    menuLabel: '',
  });

  const emit = defineEmits(['refresh']);

  const { loading, setLoading } = useLoading(true);
  const editFormTitle = ref('新建菜单资源');
  const editFormVisible = ref(false);
  const editParam = ref<Record<string, any>>({});
  const resourceList = ref<any[]>([]);
  const typeFilter = ref<'all' | 'button' | 'api'>('all');
  const keyword = ref('');

  const editFormConfig = resolveDependencies(editFormJson as any);

  const buttonResources = computed(() => resourceList.value.filter((item) => item.type === 'button'));
  const apiResources = computed(() => resourceList.value.filter((item) => item.type === 'api'));
  const typeOptions = computed(() => [
    { label: `全部 ${resourceList.value.length}`, value: 'all' },
    { label: `按钮 ${buttonResources.value.length}`, value: 'button' },
    { label: `接口 ${apiResources.value.length}`, value: 'api' },
  ]);
  const filteredResources = computed(() => {
    const text = keyword.value.trim().toLowerCase();
    return resourceList.value.filter((item) => {
      if (typeFilter.value !== 'all' && item.type !== typeFilter.value) return false;
      if (!text) return true;
      return [item.name, item.code, item.path].some((value) =>
        String(value ?? '')
          .toLowerCase()
          .includes(text),
      );
    });
  });

  const columns = [
    { title: '资源名称 / 编码', key: 'name', width: 220 },
    { title: '类型', key: 'type', width: 90, align: 'center' },
    { title: '资源路径', key: 'path' },
    { title: '状态', key: 'status', width: 90, align: 'center' },
    { title: '操作', key: 'actions', width: 130, align: 'center' },
  ] as any[];

  const METHOD_RE = /^\s*(GET|POST|PUT|DELETE|PATCH)\s+/i;
  const methodLabel = (row: any) => {
    const matched = String(row?.path ?? '').match(METHOD_RE);
    return matched ? matched[1].toUpperCase() : 'API';
  };
  const methodPath = (row: any) => String(row?.path ?? '').replace(METHOD_RE, '') || '-';
  const methodClass = (row: any) => {
    const method = methodLabel(row);
    if (method === 'GET') return 'is-get';
    if (method === 'DELETE') return 'is-danger';
    return 'is-write';
  };

  const fetchResources = async () => {
    if (props.menuId === undefined || props.menuId === null) {
      resourceList.value = [];
      return;
    }
    setLoading(true);
    try {
      const data = await list({ menuId: props.menuId });
      const records = Array.isArray(data) ? data : data?.records;
      resourceList.value = Array.isArray(records) ? records : [];
    } catch {
      resourceList.value = [];
      Message.error('获取菜单资源失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  watch(
    () => props.menuId,
    () => {
      typeFilter.value = 'all';
      keyword.value = '';
      fetchResources();
    },
    { immediate: true },
  );

  const openCreate = () => {
    editFormTitle.value = '新建菜单资源';
    editParam.value = { menuId: props.menuId };
    editFormVisible.value = true;
  };

  const editResource = (row: any) => {
    editFormTitle.value = '修改菜单资源';
    editParam.value = { ...row };
    editFormVisible.value = true;
  };

  const deleteResource = async (row: any) => {
    const result = await deleteById({ id: row.id });
    if (result) {
      Message.success('删除成功');
      await fetchResources();
      emit('refresh');
    } else {
      Message.error('删除失败');
    }
  };

  const closeModal = () => {
    editFormVisible.value = false;
    editParam.value = {};
  };

  const handleEvent = useEventHandle({
    success: async () => {
      closeModal();
      await fetchResources();
      emit('refresh');
    },
    afterClose: closeModal,
  });

  defineExpose({ openCreate });
</script>

<style scoped lang="less">
  .menu-res-panel {
    display: flex;
    min-height: 0;
    flex: 1;
    flex-direction: column;
  }
</style>

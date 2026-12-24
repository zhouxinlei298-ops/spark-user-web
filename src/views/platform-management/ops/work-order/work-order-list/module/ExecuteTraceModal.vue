<template>
  <SpAModal v-model:open="modalVisible" :width="900" title="SQL执行记录" :footer="false" @cancel="handleClose">
    <div style="padding: 12px 20px 20px">
      <SpASpin :spinning="Boolean(loading)" style="width: 100%">
        <SpEmptyState v-if="traceList.length === 0 && !loading" title="暂无执行记录" description="当前工单还没有执行记录" />
        <SpATable
          v-else
          :data-source="traceList"
          :pagination="false"
          :bordered="false"
          size="small"
          row-key="id"
          :columns="migratedTableColumns6"
        >
          <template #bodyCell="{ record, column }">
            <template v-if="column.key === 'column_2_1'">
              <SpStatusTag
                :value="record.executeStatus"
                :map="{
                  '0': { text: record.executeStatusName, color: 'orange' },
                  '1': { text: record.executeStatusName, color: 'success' },
                  '2': { text: record.executeStatusName, color: 'red' },
                }"
              />
            </template>
            <template v-if="column.key === 'column_3_2'">
              {{ record.executeDuration != null ? `${record.executeDuration}ms` : '-' }}
            </template>
            <template v-if="column.key === 'column_4_3'">
              <SpATypographyParagraph v-if="record.errorMessage" :ellipsis="{ rows: 1, tooltip: true }" style="margin-bottom: 0">
                {{ record.errorMessage }}
              </SpATypographyParagraph>
              <span v-else style="color: var(--sp-color-text-quaternary)">-</span>
            </template>
          </template>
        </SpATable>
      </SpASpin>
    </div>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { message as Message } from 'antdv-next';
  import { getExecuteTraceList } from '@/api/work-order';

  const migratedTableColumns6 = [
    {
      title: '执行人',
      dataIndex: 'executorName',
      width: 100,
      key: 'column_0_1',
    },
    {
      title: '手机号',
      dataIndex: 'executorPhone',
      width: 130,
      key: 'column_1_1',
    },
    {
      title: '执行状态',
      dataIndex: 'executeStatusName',
      width: 90,
      align: 'center',
      key: 'column_2_1',
    },
    {
      title: '耗时',
      dataIndex: 'executeDuration',
      width: 100,
      align: 'center',
      key: 'column_3_2',
    },
    {
      title: '失败原因',
      dataIndex: 'errorMessage',
      width: 200,
      ellipsis: 'false',
      key: 'column_4_3',
    },
    {
      title: '执行时间',
      dataIndex: 'createdAt',
      width: 180,
      key: 'column_5_4',
    },
  ] as any[];

  const props = defineProps({
    open: {
      type: Boolean,
      required: true,
      default: () => false,
    },
    data: {
      type: Object,
      required: false,
      default: () => ({}),
    },
  });

  const emit = defineEmits(['event']);

  const modalVisible = ref(false);
  const loading = ref(false);
  const traceList = ref<any[]>([]);

  const loadData = async (workOrderId: number) => {
    loading.value = true;
    try {
      const data = await getExecuteTraceList(workOrderId);
      traceList.value = data || [];
    } catch (_error) {
      Message.error('加载执行记录失败');
    } finally {
      loading.value = false;
    }
  };

  const handleClose = () => {
    traceList.value = [];
    emit('event', 'close');
  };

  watch(
    () => props.open,
    (newValue) => {
      modalVisible.value = newValue;
      if (newValue && props.data?.id) {
        loadData(props.data.id);
      }
    },
    { immediate: true },
  );
</script>

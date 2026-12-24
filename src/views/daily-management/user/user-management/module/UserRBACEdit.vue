<template>
  <SpARow v-if="rbacModel === RBAC_MODELS.RBAC0" :gutter="16" justify="start">
    <SpACol :span="12"
      ><SpAFormItem v-bind="verticalItemCols" name="organizationType" label="组织类别"
        ><SpSelectDS
          :model-value="rbac0.organizationType"
          :datasource="organizationGroupDataSource"
          :disabled="readonly"
          placeholder="请选择组织类别"
          @update:model-value="updateRbac0('organizationType', $event)" /></SpAFormItem
    ></SpACol>
    <SpACol :span="12">
      <SpAFormItem
        v-if="rbac0.organizationType === ORGANIZATION_TYPE.ENTERPRISE"
        v-bind="verticalItemCols"
        name="socialCreditCode"
        label="所属企业"
        ><SpSelectDS
          :model-value="rbac0.socialCreditCode"
          :datasource="enterpriseDataSource"
          :disabled="readonly"
          placeholder="请选择所属企业"
          @update:model-value="updateRbac0('socialCreditCode', $event)"
      /></SpAFormItem>
      <SpAFormItem v-else v-bind="verticalItemCols" name="organizationId" label="组织"
        ><SpSelectDS
          :model-value="rbac0.organizationId"
          :datasource="organizationDataSource"
          :disabled="readonly"
          placeholder="请选择组织"
          @update:model-value="updateRbac0('organizationId', $event)"
      /></SpAFormItem>
    </SpACol>
    <SpACol :span="12"
      ><SpAFormItem v-bind="verticalItemCols" name="roleIdList" label="角色"
        ><SpSelectDS
          :model-value="rbac0.roleIdList"
          :datasource="roleDataSource"
          :disabled="readonly"
          placeholder="请选择角色"
          multiple
          @update:model-value="updateRbac0('roleIdList', $event)" /></SpAFormItem
    ></SpACol>
    <SpACol :span="12"
      ><SpAFormItem v-bind="verticalItemCols" name="stationIdList" label="岗位"
        ><SpSelectDS
          :model-value="rbac0.stationIdList"
          :datasource="stationDataSource"
          :disabled="readonly"
          placeholder="请选择岗位"
          multiple
          @update:model-value="updateRbac0('stationIdList', $event)" /></SpAFormItem
    ></SpACol>
  </SpARow>

  <SpARow v-else-if="rbacModel === RBAC_MODELS.RBAC1" :gutter="16" justify="start">
    <SpACol :span="12"
      ><SpAFormItem v-bind="verticalItemCols" name="organizationIdList" label="所属组织"
        ><SpSelectDS
          :model-value="rbac1.organizationIdList"
          :datasource="organizationDataSource"
          :disabled="readonly"
          placeholder="请选择所属组织"
          multiple
          @update:model-value="updateRbac1('organizationIdList', $event)" /></SpAFormItem
    ></SpACol>
    <SpACol :span="12"
      ><SpAFormItem v-bind="verticalItemCols" name="roleIdList" label="角色"
        ><SpSelectDS
          :model-value="rbac1.roleIdList"
          :datasource="roleDataSource"
          :disabled="readonly"
          placeholder="请选择角色"
          multiple
          @update:model-value="updateRbac1('roleIdList', $event)" /></SpAFormItem
    ></SpACol>
  </SpARow>

  <template v-else-if="rbacModel === RBAC_MODELS.RBAC2">
    <div class="rbac2-toolbar">
      <SpAButton type="primary" :disabled="readonly" @click="handleAddTableData">
        <template #icon><SpIcon name="icon-plus" /></template>
        新增授权
      </SpAButton>
    </div>
    <SpATable :columns="columns" :data-source="rbac2TableData" :pagination="false" row-key="organizationId">
      <template #bodyCell="{ record, column, index }">
        <template v-if="column.dataIndex === 'roleLabels'">
          <SpASpace wrap>
            <SpATag v-for="item in record.roleLabels" :key="item" color="blue">{{ item }}</SpATag>
          </SpASpace>
        </template>
        <template v-if="column.dataIndex === 'stationLabels'">
          <SpASpace wrap>
            <SpATag v-for="item in record.stationLabels" :key="item" color="blue">{{ item }}</SpATag>
          </SpASpace>
        </template>
        <template v-if="column.dataIndex === 'operation'">
          <SpASpace>
            <SpAButton type="primary" size="small" :disabled="readonly" @click="handleEditRow(index)">编辑</SpAButton>
            <SpAButton type="primary" size="small" danger :disabled="readonly" @click="handleDelete(index)">删除</SpAButton>
          </SpASpace>
        </template>
      </template>
    </SpATable>
  </template>

  <SpAEmpty v-else description="请选择权限模型" />
  <OrganizationRoleStationEdit
    v-model:open="rbac2EditVisible"
    :data="rbac2EditData"
    :exist-organization-ids="rbac2ExistOrganizationIds"
    @ok="handleRbac2EditOk"
  />
</template>

<script lang="ts" setup>
  import { message as Message } from 'antdv-next';

  import { computed, ref, watch } from 'vue';
  import { dataSourceManager } from '@sparkzxl/ui-components';
  import { ORGANIZATION_TYPE, RBAC_MODELS } from '@/types/RBAC';
  import type { RBAC, RBAC0, RBAC1, RBAC2, OrganizationRoleStation } from '@/types/RBAC';
  import OrganizationRoleStationEdit from './OrganizationRoleStationEdit.vue';

  interface Props {
    modelValue: RBAC;
    rbacModel: string;
    userType?: string;
    rawData?: unknown;
    readonly?: boolean;
  }

  interface Rbac2EditResult {
    rawData: Pick<OrganizationRoleStation, 'organizationType' | 'organizationId' | 'roleIdList' | 'stationIdList'>;
    labels: Pick<OrganizationRoleStation, 'organizationTypeLabel' | 'organizationLabel' | 'roleLabels' | 'stationLabels'>;
  }

  const props = defineProps<Props>();
  const emit = defineEmits<{ 'update:modelValue': [value: RBAC] }>();

  // 与基本信息区保持一致的垂直标签风格（标签在上、控件通栏）。
  const verticalItemCols = { labelCol: { span: 24 }, wrapperCol: { span: 24 } };

  const emptyRbac0 = (): RBAC0 => ({ organizationType: '', organizationId: '', socialCreditCode: '', roleIdList: [], stationIdList: [] });
  const emptyRbac1 = (): RBAC1 => ({ organizationIdList: [], roleIdList: [] });
  const rbac0 = computed(() => props.modelValue.rbac0 ?? emptyRbac0());
  const rbac1 = computed(() => props.modelValue.rbac1 ?? emptyRbac1());
  const rbac2TableData = computed(() => props.modelValue.rbac2?.dataList ?? []);

  const organizationGroupDataSource = ref();
  const enterpriseDataSource = ref();
  const organizationDataSource = ref();
  const roleDataSource = ref();
  const stationDataSource = ref();
  const rbac2EditVisible = ref(false);
  const rbac2EditIndex = ref(-1);
  const rbac2EditData = ref<OrganizationRoleStation | null>(null);
  // 排除当前编辑行后的组织 id 集合，供行编辑弹窗做重复组织校验（row-key 依赖 organizationId 唯一）。
  const rbac2ExistOrganizationIds = computed(() =>
    rbac2TableData.value.filter((_, index) => index !== rbac2EditIndex.value).map((item) => item.organizationId),
  );
  let dataSourcesPromise: Promise<void> | null = null;
  let organizationRequestVersion = 0;

  const columns = [
    { title: '组织类别', dataIndex: 'organizationTypeLabel', width: 150 },
    { title: '组织', dataIndex: 'organizationLabel', width: 250 },
    { title: '角色', dataIndex: 'roleLabels', slotName: 'roleLabels', width: 250 },
    { title: '岗位', dataIndex: 'stationLabels', slotName: 'stationLabels', width: 250 },
    { title: '操作', slotName: 'operation', width: 150 },
  ];

  // SpSelectDS 的 v-model 值类型是 `string | number | boolean | 数组 | null | undefined`，
  // 模板绑定 `$event` 时无法收窄，这里显式归一化后再写回模型。
  const toSelectText = (value: unknown): string => (value === null || value === undefined ? '' : String(value));
  const toSelectTextList = (value: unknown): string[] => {
    if (Array.isArray(value)) return value.map((item) => String(item));
    if (value === null || value === undefined || value === '') return [];
    return [String(value)];
  };

  const updateRbac0 = (key: keyof RBAC0, value: unknown) => {
    // 角色/岗位是 List 契约（后端 RBAC0DTO 为 List<Long>），按列表归一化，其余单值字段按文本归一化
    const isListKey = key === 'roleIdList' || key === 'stationIdList';
    const text = isListKey ? toSelectTextList(value) : toSelectText(value);
    const nextRbac0 = { ...rbac0.value, [key]: text } as RBAC0;
    if (key === 'organizationType' && text !== rbac0.value.organizationType) {
      nextRbac0.organizationId = '';
      nextRbac0.socialCreditCode = '';
    }
    emit('update:modelValue', { ...props.modelValue, rbac0: nextRbac0 });
  };

  const updateRbac1 = (key: 'organizationIdList' | 'roleIdList', value: unknown) => {
    emit('update:modelValue', { ...props.modelValue, rbac1: { ...rbac1.value, [key]: toSelectTextList(value) } });
  };

  const replaceRbac2Data = (dataList: OrganizationRoleStation[]) => {
    emit('update:modelValue', { ...props.modelValue, rbac2: { dataList } as RBAC2 });
  };

  const ensureDataSources = async () => {
    if (dataSourcesPromise) {
      await dataSourcesPromise;
      return;
    }
    dataSourcesPromise = (async () => {
      const [organizationGroupDS, roleDS, stationDS, enterpriseDS, organizationDS] = await Promise.all([
        dataSourceManager.createHttpStaticSource(
          { url: '/admin/organization-group/list', parameter: {}, method: 'post' },
          { convert: '{"key":"id","label":"name","value":"code"}', multiple: false },
        ),
        dataSourceManager.createHttpStaticSource(
          { url: '/admin/role/list', parameter: { status: true }, method: 'post' },
          { multiple: true, convert: '{"key":"id","label":"name","tag":"typeName","value":"id"}' },
        ),
        dataSourceManager.createHttpStaticSource(
          { url: '/admin/station/list', parameter: { status: true }, method: 'post' },
          { multiple: true, convert: '{"key":"id","label":"name","tag":"typeName","value":"id"}' },
        ),
        dataSourceManager.createHttpStaticSource(
          { url: '/admin/enterprise/list', parameter: {}, method: 'post' },
          { convert: '{"key":"socialCreditCode","label":"enterpriseName","value":"socialCreditCode"}', multiple: false },
        ),
        dataSourceManager.createHttpStaticSource(
          { url: '/admin/organization/list', parameter: { status: true }, method: 'post' },
          { convert: '{"key":"id","label":"label","tag":"organizationTypeName","value":"id"}', multiple: true },
        ),
      ]);
      organizationGroupDataSource.value = organizationGroupDS;
      roleDataSource.value = roleDS;
      stationDataSource.value = stationDS;
      enterpriseDataSource.value = enterpriseDS;
      organizationDataSource.value = organizationDS;
    })();
    try {
      await dataSourcesPromise;
    } catch (error) {
      dataSourcesPromise = null;
      throw error;
    }
  };

  const handleDelete = (rowIndex: number) => {
    replaceRbac2Data(rbac2TableData.value.filter((_, index) => index !== rowIndex));
  };

  const handleAddTableData = () => {
    rbac2EditIndex.value = -1;
    rbac2EditData.value = null;
    rbac2EditVisible.value = true;
  };

  const handleEditRow = (rowIndex: number) => {
    rbac2EditIndex.value = rowIndex;
    rbac2EditData.value = { ...rbac2TableData.value[rowIndex] };
    rbac2EditVisible.value = true;
  };

  const handleRbac2EditOk = (data: Rbac2EditResult) => {
    const rowData: OrganizationRoleStation = { ...data.rawData, ...data.labels };
    const nextData = [...rbac2TableData.value];
    if (rbac2EditIndex.value === -1) nextData.push(rowData);
    else nextData[rbac2EditIndex.value] = rowData;
    replaceRbac2Data(nextData);
    rbac2EditVisible.value = false;
  };

  const convertRbacData = (data: any): RBAC => {
    const converted: RBAC = { rbac0: emptyRbac0(), rbac1: emptyRbac1(), rbac2: { dataList: [] } as RBAC2 };
    if (props.rbacModel === RBAC_MODELS.RBAC0) {
      const enterprise = data?.rbac0?.enterprise;
      const organization = data?.rbac0?.organization;
      converted.rbac0 = {
        organizationType: enterprise ? ORGANIZATION_TYPE.ENTERPRISE : (organization?.organizationType ?? ''),
        organizationId: organization?.id ?? '',
        socialCreditCode: enterprise?.socialCreditCode ?? '',
        roleIdList: data?.rbac0?.roleList?.map((item: any) => item.id) ?? [],
        stationIdList: data?.rbac0?.stationList?.map((item: any) => item.id) ?? [],
      };
    } else if (props.rbacModel === RBAC_MODELS.RBAC1) {
      converted.rbac1 = {
        organizationIdList: data?.rbac1?.organizationList?.map((item: any) => item.id) ?? [],
        roleIdList: data?.rbac1?.roleList?.map((item: any) => item.id) ?? [],
      };
    } else if (props.rbacModel === RBAC_MODELS.RBAC2) {
      converted.rbac2 = {
        dataList: (data?.rbac2?.dataList ?? []).filter(Boolean).map((item: any) => {
          const { organization } = item;
          return {
            organizationType: organization?.organizationType ?? '',
            organizationId: organization?.id ?? '',
            roleIdList: item.roleList?.map((role: any) => role.id) ?? [],
            stationIdList: item.stationList?.map((station: any) => station.id) ?? [],
            organizationTypeLabel: organization?.organizationTypeName ?? '',
            organizationLabel: organization?.label ?? organization?.name ?? '',
            roleLabels: item.roleList?.map((role: any) => role.name) ?? [],
            stationLabels: item.stationList?.map((station: any) => station.name) ?? [],
          };
        }),
      } as RBAC2;
    }
    return converted;
  };

  watch(
    () => props.rbacModel,
    async (model) => {
      if (model === RBAC_MODELS.RBAC0 || model === RBAC_MODELS.RBAC1) {
        try {
          await ensureDataSources();
        } catch (_error) {
          Message.error('权限配置数据加载失败，请重试');
        }
      }
    },
    { immediate: true },
  );

  watch(
    () => rbac0.value.organizationType,
    async (newOrganizationType) => {
      if (props.rbacModel !== RBAC_MODELS.RBAC0) return;
      if (!newOrganizationType || newOrganizationType === ORGANIZATION_TYPE.ENTERPRISE) {
        organizationDataSource.value = null;
        return;
      }
      organizationRequestVersion += 1;
      const requestVersion = organizationRequestVersion;
      try {
        const source = await dataSourceManager.createHttpStaticSource(
          { url: '/admin/organization/list', parameter: { organizationType: newOrganizationType, status: true }, method: 'post' },
          { convert: '{"key":"id","label":"label","tag":"organizationTypeName","value":"id"}', multiple: false },
        );
        if (requestVersion === organizationRequestVersion) organizationDataSource.value = source;
      } catch (_error) {
        if (requestVersion === organizationRequestVersion) Message.error('组织数据加载失败，请重试');
      }
    },
  );

  watch(
    () => props.rawData,
    (rawData) => {
      if (rawData && props.rbacModel) emit('update:modelValue', convertRbacData(rawData));
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .rbac2-toolbar {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 12px;
  }
</style>

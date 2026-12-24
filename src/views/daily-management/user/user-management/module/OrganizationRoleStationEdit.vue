<template>
  <SpAModal v-model:open="modalVisible" title="组织权限配置" :width="600" @ok="handleBeforeOk" @cancel="handleCancel">
    <SpAForm ref="formRef" :model="formData" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
      <SpAFormItem name="organizationType" label="组织类别" :rules="formRules.organizationType">
        <SpSelectDS v-model="formData.organizationType" :datasource="organizationGroupDataSource" placeholder="请选择组织类别" />
      </SpAFormItem>

      <SpAFormItem name="organizationId" label="组织" :rules="formRules.organizationId">
        <SpSelectDS v-model="formData.organizationId" :datasource="organizationDataSource" placeholder="请选择组织" />
      </SpAFormItem>

      <SpAFormItem name="roleIdList" label="角色">
        <SpSelectDS v-model="formData.roleIdList" :datasource="roleDataSource" placeholder="请选择角色" multiple />
      </SpAFormItem>

      <SpAFormItem name="stationIdList" label="岗位">
        <SpSelectDS v-model="formData.stationIdList" :datasource="stationDataSource" placeholder="请选择岗位" multiple />
      </SpAFormItem>
    </SpAForm>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { message as Message } from 'antdv-next';
  import { ref, watch, computed } from 'vue';
  import type { Rule as FieldRule, FormInstance } from 'antdv-next';
  import { dataSourceManager } from '@sparkzxl/ui-components';

  defineOptions({
    name: 'OrganizationRoleStationEdit',
  });

  interface Props {
    open: boolean;
    data?: any;
    /** 表格中其他行已使用的组织 id，用于拦截重复组织（row-key 依赖 organizationId 唯一） */
    existOrganizationIds?: Array<string | number>;
  }

  const props = withDefaults(defineProps<Props>(), {
    open: false,
    data: undefined,
    existOrganizationIds: () => [],
  });

  const emit = defineEmits<{
    'update:open': [value: boolean];
    'ok': [data: any];
  }>();

  const formRef = ref<FormInstance>();
  const formRules: Record<string, FieldRule[]> = {
    organizationType: [{ required: true, message: '请选择组织类别' }],
    organizationId: [{ required: true, message: '请选择组织' }],
  };
  const modalVisible = computed({
    get: () => props.open,
    set: (val) => emit('update:open', val),
  });

  interface FormData {
    organizationType: string;
    organizationId: string | number;
    roleIdList: Array<string | number>;
    stationIdList: Array<string | number>;
    organizationTypeLabel: string;
    organizationLabel: string;
    roleLabels: string[];
    stationLabels: string[];
  }

  // 表单数据（包含显示用的文案）
  const formData = ref<FormData>({
    organizationType: '',
    organizationId: '',
    roleIdList: [],
    stationIdList: [],
    // 文案字段（用于显示）
    organizationTypeLabel: '',
    organizationLabel: '',
    roleLabels: [] as string[],
    stationLabels: [] as string[],
  });

  // 数据源
  const organizationGroupDataSource = ref();
  const organizationDataSource = ref();
  const roleDataSource = ref();
  const stationDataSource = ref();
  let dataSourcesPromise: Promise<void> | null = null;
  let organizationRequestVersion = 0;

  // 初始化组织类别数据源
  const initDataSources = async () => {
    if (dataSourcesPromise) {
      await dataSourcesPromise;
      return;
    }
    dataSourcesPromise = (async () => {
      const [organizationGroupSource, roleSource, stationSource] = await Promise.all([
        dataSourceManager.createHttpStaticSource(
          { url: '/admin/organization-group/list', parameter: { excludeCodeList: ['enterprise'] }, method: 'post' },
          { convert: '{"key":"id","label":"name","value":"code"}', multiple: false },
        ),
        dataSourceManager.createHttpStaticSource(
          { url: '/admin/role/list', parameter: { status: true }, method: 'post' },
          { multiple: true, convert: '{"key":"id","label":"name","tag":"typeName","value":"id"}' },
        ),
        dataSourceManager.createHttpStaticSource(
          { url: '/admin/station/list', parameter: { status: true }, method: 'post' },
          { convert: '{"key":"id","label":"name","tag":"typeName","value":"id"}', multiple: true },
        ),
      ]);
      organizationGroupDataSource.value = organizationGroupSource;
      roleDataSource.value = roleSource;
      stationDataSource.value = stationSource;
    })();
    try {
      await dataSourcesPromise;
    } catch (error) {
      dataSourcesPromise = null;
      throw error;
    }
  };

  // 根据组织类别加载组织数据源
  const loadOrganizationDataSource = async (organizationType: string) => {
    if (!organizationType) {
      organizationDataSource.value = null;
      return;
    }
    organizationRequestVersion += 1;
    const requestVersion = organizationRequestVersion;
    const dataSource = await dataSourceManager.createHttpStaticSource(
      {
        url: '/admin/organization/list',
        parameter: { organizationType, status: true },
        method: 'post',
      },
      {
        convert: '{"key":"id","label":"label","value":"id"}',
        multiple: false,
      },
    );
    if (requestVersion === organizationRequestVersion) {
      organizationDataSource.value = dataSource;
    }
  };

  // 从数据源的 data 中获取文案
  const getLabelFromDataSource = (dataSource: any, value: string | number): string => {
    if (!dataSource?.data || !value) return String(value);
    const item = dataSource.data.find((d: any) => String(d.value) === String(value));
    return item?.label || String(value);
  };

  // 更新文案显示
  const updateLabels = () => {
    formData.value.organizationTypeLabel = getLabelFromDataSource(organizationGroupDataSource.value, formData.value.organizationType);
    formData.value.organizationLabel = getLabelFromDataSource(organizationDataSource.value, formData.value.organizationId);
    formData.value.roleLabels = formData.value.roleIdList.map((id) => getLabelFromDataSource(roleDataSource.value, id));
    formData.value.stationLabels = formData.value.stationIdList.map((id) => getLabelFromDataSource(stationDataSource.value, id));
  };

  // 监听组织类别变化
  watch(
    () => formData.value.organizationType,
    async (newType, oldType) => {
      // 如果是编辑且有旧值，说明是初始化，不清空组织
      // 如果是新建或者用户手动切换，清空组织
      if (oldType !== undefined && oldType !== '' && newType !== oldType) {
        formData.value.organizationId = '';
        formData.value.organizationLabel = '';
      }
      await loadOrganizationDataSource(newType);
      updateLabels();
    },
  );

  // 监听表单数据变化，更新文案
  watch(
    () => [formData.value.organizationId, formData.value.roleIdList, formData.value.stationIdList],
    () => {
      updateLabels();
    },
    { deep: true },
  );

  // 监听 open 变化，初始化数据
  watch(
    () => props.open,
    async (open) => {
      if (open) {
        try {
          await initDataSources();
          if (props.data) {
            // 编辑模式：填充数据
            formData.value = {
              organizationType: props.data.organizationType || '',
              organizationId: props.data.organizationId || '',
              roleIdList: [...(props.data.roleIdList || [])],
              stationIdList: [...(props.data.stationIdList || [])],
              organizationTypeLabel: '',
              organizationLabel: '',
              roleLabels: [],
              stationLabels: [],
            };
          } else {
            // 新建模式：清空数据
            formData.value = {
              organizationType: '',
              organizationId: '',
              roleIdList: [],
              stationIdList: [],
              organizationTypeLabel: '',
              organizationLabel: '',
              roleLabels: [],
              stationLabels: [],
            };
            organizationDataSource.value = null;
          }
          await loadOrganizationDataSource(formData.value.organizationType);
          updateLabels();
        } catch (_error) {
          Message.error('权限配置数据加载失败，请重试');
        }
      }
    },
  );
  const handleBeforeOk = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 必须用 try/catch 判断校验失败，不能以返回值真假作判断。
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }

    // 重复组织会破坏表格 row-key（organizationId），在弹窗内拦截并保持弹窗打开。
    const duplicate = props.existOrganizationIds.some((exist) => String(exist) === String(formData.value.organizationId));
    if (duplicate) {
      Message.warning('该组织已存在授权记录，请勿重复添加');
      return;
    }

    // 返回包含原始值和文案的数据结构
    const submitData = {
      // 原始提交值
      rawData: {
        organizationType: formData.value.organizationType,
        organizationId: formData.value.organizationId,
        roleIdList: formData.value.roleIdList,
        stationIdList: formData.value.stationIdList,
      },
      // 文案字段（用于表格显示）
      labels: {
        organizationTypeLabel: formData.value.organizationTypeLabel,
        organizationLabel: formData.value.organizationLabel,
        roleLabels: formData.value.roleLabels,
        stationLabels: formData.value.stationLabels,
      },
    };

    emit('ok', submitData);
    emit('update:open', false);
  };

  const handleCancel = () => {
    emit('update:open', false);
  };
</script>

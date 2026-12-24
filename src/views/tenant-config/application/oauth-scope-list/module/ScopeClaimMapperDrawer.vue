<template>
  <SpAModal v-model:open="modalVisible" :width="780" :title="`声明映射 — ${scopeCode}`" :footer="false" @cancel="handleClose">
    <div class="mapper-intro">
      <SpIcon name="icon-info-circle" />
      <span>配置该 Scope 激活时向令牌/UserInfo 透出的扩展声明（Claim）。标准 OIDC 声明由系统自动处理，此处仅配置自定义声明。</span>
    </div>

    <SpATable
      :data-source="tableData"
      :loading="Boolean(loading)"
      :pagination="false"
      row-key="id"
      :scroll="{ y: 320 }"
      :columns="migratedTableColumns7"
    >
      <template #bodyCell="{ record, column }">
        <template v-if="column.key === 'column_1_1'">
          <SpATag :color="sourceTypeColor(record.sourceType)">{{ sourceTypeLabel(record.sourceType) }}</SpATag>
        </template>
        <template v-if="column.key === 'column_3_2'">
          <SpASpace wrap :size="4">
            <SpATag v-for="t in parseTargets(record.tokenTargets)" :key="t" color="blue">
              {{ targetLabel(t) }}
            </SpATag>
          </SpASpace>
        </template>
        <template v-if="column.key === 'column_4_3'">
          <SpATag v-if="record.consentRequired" color="red">需确认</SpATag>
          <SpATag v-else color="default">自动</SpATag>
        </template>
        <template v-if="column.key === 'column_5_4'">
          <SpATag v-if="record.enabled" color="success">启用</SpATag>
          <SpATag v-else color="default">禁用</SpATag>
        </template>
        <template v-if="column.key === 'column_6_5'">
          <SpASpace :size="4">
            <SpAButton v-if="!record.isSystemLocked" color="primary" variant="text" size="small" @click="editRow(record)"> 编辑 </SpAButton>
            <SpATag v-else color="default">
              <template #icon><SpIcon name="icon-lock" /></template>
              锁定
            </SpATag>
            <SpAPopconfirm
              v-if="!record.isSystemLocked"
              title="确定删除该声明映射？"
              :ok-button-props="DANGER_OK_BUTTON_PROPS"
              ok-text="删除"
              @confirm="deleteRow(record as any)"
            >
              <SpAButton type="text" danger size="small">删除</SpAButton>
            </SpAPopconfirm>
          </SpASpace>
        </template>
      </template>
    </SpATable>

    <SpAButton type="primary" size="small" style="margin-top: 12px" @click="addRow">
      <template #icon><SpIcon name="icon-plus" /></template>
      新增声明映射
    </SpAButton>

    <!-- 行编辑弹窗 -->
    <SpAModal
      v-model:open="rowFormVisible"
      :width="520"
      :title="rowIsEdit ? '编辑声明映射' : '新增声明映射'"
      ok-text="保存"
      cancel-text="取消"
      @ok="handleRowBeforeOk"
    >
      <SpAForm ref="rowFormRef" :model="rowFormModel" :label-col="{ span: 7 }" :wrapper-col="{ span: 17 }">
        <SpAFormItem name="claimName" label="声明名称" :rules="claimNameRules">
          <SpAInput
            v-model:value="rowFormModel.claimName"
            :max-length="128"
            :disabled="rowIsEdit && rowFormModel.isSystemLocked"
            placeholder="如 mfa_enabled、userType"
          />
        </SpAFormItem>
        <SpAFormItem name="sourceType" label="来源类型" :rules="[{ required: true, message: '请选择来源类型' }]">
          <SpASelect
            v-model:value="rowFormModel.sourceType"
            :disabled="rowIsEdit && rowFormModel.isSystemLocked"
            :options="SOURCE_TYPE_OPTIONS"
          />
        </SpAFormItem>
        <SpAFormItem name="sourceExpr" label="来源表达式">
          <SpSelectDS
            v-if="isSelectableSource"
            v-model="rowFormModel.sourceExpr"
            :datasource="sourceExprDatasource"
            placeholder="选择来源表达式"
          />
          <SpAInput
            v-else
            v-model:value="rowFormModel.sourceExpr"
            :max-length="255"
            :disabled="rowIsEdit && rowFormModel.isSystemLocked"
            placeholder="静态字面值，如 true"
          />
        </SpAFormItem>
        <SpAFormItem name="tokenTargetList" label="令牌位置" :rules="[{ required: true, message: '至少选择一个令牌位置', type: 'array' }]">
          <SpACheckboxGroup v-model:value="rowFormModel.tokenTargetList" class="token-target-group--vertical">
            <SpACheckbox value="USERINFO">UserInfo 端点</SpACheckbox>
            <SpACheckbox value="ID_TOKEN">ID Token</SpACheckbox>
            <SpACheckbox value="ACCESS_TOKEN">Access Token</SpACheckbox>
            <SpACheckbox value="INTROSPECTION">内省端点 (Introspection)</SpACheckbox>
          </SpACheckboxGroup>
        </SpAFormItem>
        <SpAFormItem name="consentRequired" label="需要确认">
          <SpASwitch v-model:checked="rowFormModel.consentRequired" />
          <span class="inline-hint">开启后仅当用户已完成该声明确认授权时才透出。</span>
        </SpAFormItem>
        <SpAFormItem name="enabled" label="启用">
          <SpASwitch v-model:checked="rowFormModel.enabled" />
        </SpAFormItem>
        <SpAFormItem name="sortOrder" label="排序">
          <SpAInputNumber v-model:value="rowFormModel.sortOrder" :min="0" :max="999" />
        </SpAFormItem>
      </SpAForm>
    </SpAModal>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { computed, ref, watchEffect } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { message as Message } from 'antdv-next';
  import { dataSourceManager } from '@sparkzxl/ui-components';

  import {
    list as fetchMappers,
    save,
    update,
    deleteById,
    type ScopeClaimMapperRecord,
    type ClaimSourceType,
  } from '@/api/scope-claim-mapper';
  import { list as fetchTemplateFields } from '@/api/template-field';

  // Select 必须走 options 数据驱动：antdv-next 下子节点式 option 不产生选项。
  const SOURCE_TYPE_OPTIONS = [
    { value: 'USER_ATTRIBUTE', label: '用户属性 (USER_ATTRIBUTE)' },
    { value: 'USER_PROPERTY', label: '用户标准属性 (USER_PROPERTY)' },
    { value: 'STATIC', label: '静态值 (STATIC)' },
  ];

  const migratedTableColumns7 = [
    {
      title: '声明名称',
      dataIndex: 'claimName',
      width: 140,
      key: 'column_0_1',
    },
    {
      title: '来源类型',
      width: 120,
      key: 'column_1_1',
    },
    {
      title: '来源表达式',
      dataIndex: 'sourceExpr',
      width: 160,
      key: 'column_2_2',
    },
    {
      title: '令牌位置',
      width: 160,
      key: 'column_3_2',
    },
    {
      title: '确认',
      width: 70,
      align: 'center',
      key: 'column_4_3',
    },
    {
      title: '状态',
      width: 70,
      align: 'center',
      key: 'column_5_4',
    },
    {
      title: '操作',
      width: 130,
      align: 'center',
      fixed: 'right',
      key: 'column_6_5',
    },
  ] as any[];

  const props = defineProps({
    open: { type: Boolean, required: true, default: () => false },
    scopeCode: { type: String, required: true, default: '' },
  });
  const emit = defineEmits(['event']);

  const modalVisible = ref(props.open);
  const loading = ref(false);
  const tableData = ref<ScopeClaimMapperRecord[]>([]);

  const rowFormVisible = ref(false);
  const rowFormRef = ref();
  const rowIsEdit = ref(false);

  const claimNameRules = [
    { required: true, message: '请输入声明名称' },
    { match: /^[a-zA-Z][a-zA-Z0-9_:.-]{0,127}$/, message: '以字母开头，仅含字母、数字、下划线、冒号、点、短横线' },
  ];

  const generateRowForm = (): ScopeClaimMapperRecord & { tokenTargetList: string[] } => ({
    scopeCode: props.scopeCode,
    claimName: '',
    sourceType: 'USER_ATTRIBUTE' as ClaimSourceType,
    sourceExpr: '',
    tokenTargets: 'USERINFO',
    tokenTargetList: ['USERINFO'],
    consentRequired: false,
    isSystemLocked: false,
    sortOrder: 0,
    enabled: true,
  });
  const rowFormModel = ref(generateRowForm());

  // 固定列来自 sys_users 表的写死映射，始终可用
  const fixedUserAttributes = ['user_type', 'user_type_name', 'user_code', 'rbac_model', 'organization_id'];
  // 数据扩展来自 sys_template_field(template_code=user)，按租户配置动态加载
  const extendedUserAttributes = ref<string[]>([]);

  const loadUserTemplateFields = async () => {
    try {
      const fields = await fetchTemplateFields({ templateCode: 'user' });
      if (Array.isArray(fields)) {
        extendedUserAttributes.value = fields
          .map((f: any) => f.fieldCode)
          .filter((code: string) => code && !fixedUserAttributes.includes(code));
      }
    } catch {
      // 模板字段加载失败时仅保留固定列
    }
  };
  // 标准属性先从 principal 字段解析，命中不到再回退到 claims 映射
  const userPropertyOptions = [
    'subject',
    'username',
    'email',
    'display_name',
    'tenant_id',
    'phone_number',
    'nickname',
    'picture',
    'gender',
    'birthdate',
    'address',
  ];
  const isSelectableSource = computed(
    () => rowFormModel.value.sourceType === 'USER_ATTRIBUTE' || rowFormModel.value.sourceType === 'USER_PROPERTY',
  );
  const sourceExprDatasource = computed(() => {
    let options: { value: string; label: string; tag: string }[] = [];
    switch (rowFormModel.value.sourceType) {
      case 'USER_ATTRIBUTE':
        options = [
          ...fixedUserAttributes.map((code) => ({ value: code, label: code, tag: '固定' })),
          ...extendedUserAttributes.value.map((code) => ({ value: code, label: code, tag: '扩展' })),
        ];
        break;
      case 'USER_PROPERTY':
        options = userPropertyOptions.map((code) => ({ value: code, label: code, tag: '标准' }));
        break;
      default:
        break;
    }
    return dataSourceManager.createStaticSource(options);
  });

  const sourceTypeLabel = (t: string) => {
    const map: Record<string, string> = {
      USER_ATTRIBUTE: '用户属性',
      USER_PROPERTY: '标准属性',
      STATIC: '静态值',
    };
    return map[t] || t;
  };
  const sourceTypeColor = (t: string) => {
    const map: Record<string, string> = {
      USER_ATTRIBUTE: 'blue',
      USER_PROPERTY: 'cyan',
      STATIC: 'default',
    };
    return map[t] || 'default';
  };

  const targetLabel = (t: string) => {
    const map: Record<string, string> = {
      USERINFO: 'UserInfo',
      ID_TOKEN: 'ID Token',
      ACCESS_TOKEN: 'Access Token',
      INTROSPECTION: '内省',
    };
    return map[t] || t;
  };
  const parseTargets = (s?: string): string[] => {
    if (!s) return [];
    return s
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  };
  const joinTargets = (list: string[]): string => list.join(',');

  const fetchData = async () => {
    if (!props.scopeCode) return;
    loading.value = true;
    try {
      tableData.value = await fetchMappers({ scopeCode: props.scopeCode });
    } finally {
      loading.value = false;
    }
  };

  const handleClose = () => {
    emit('event', 'close');
  };

  const addRow = () => {
    rowIsEdit.value = false;
    rowFormModel.value = generateRowForm();
    rowFormVisible.value = true;
  };

  const editRow = (record: ScopeClaimMapperRecord) => {
    rowIsEdit.value = true;
    rowFormModel.value = {
      ...generateRowForm(),
      ...record,
      tokenTargetList: parseTargets(record.tokenTargets),
    };
    rowFormVisible.value = true;
  };

  const deleteRow = async (record: ScopeClaimMapperRecord) => {
    if (!record.id) return;
    const ok = await deleteById({ id: record.id });
    if (ok) {
      Message.success('声明映射已删除');
      await fetchData();
    } else {
      Message.error('删除失败');
    }
  };

  const handleRowBeforeOk = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 必须用 try/catch 判断校验失败，不能以返回值真假作判断。
    try {
      await rowFormRef.value?.validate();
    } catch {
      return;
    }
    const submitData: ScopeClaimMapperRecord = {
      ...rowFormModel.value,
      scopeCode: props.scopeCode,
      tokenTargets: joinTargets(rowFormModel.value.tokenTargetList),
    };
    delete (submitData as any).tokenTargetList;
    const result = rowIsEdit.value ? await update(submitData) : await save(submitData);
    if (result) {
      Message.success(rowIsEdit.value ? '声明映射已更新' : '声明映射已新增');
      rowFormVisible.value = false;
      await fetchData();
    } else {
      // 保存接口已在上分支提示失败；此处无需额外处理。
    }
  };

  watchEffect(() => {
    modalVisible.value = props.open;
    if (props.open && props.scopeCode) {
      fetchData();
      loadUserTemplateFields();
    }
  });
</script>

<style scoped lang="less">
  .token-target-group--vertical {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .mapper-intro {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    margin-bottom: 14px;
    padding: 10px 14px;
    border-radius: 6px;
    background: var(--sp-color-fill-subtle);
    color: var(--sp-color-text-secondary);
    font-size: 12px;
    line-height: 1.6;
  }
  .inline-hint {
    margin-left: 12px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }
</style>

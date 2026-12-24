<template>
  <SpADrawer
    :open="drawerVisible"
    :size="'min(100vw, 1100px)'"
    :styles="{ body: { padding: 0, background: 'var(--sp-color-surface-container)' } }"
    :title="title"
    destroy-on-hidden
    @close="handleClose"
  >
    <div class="user-view">
      <SpATabs v-model:active-key="activeTab" type="line" :items="viewTabs" destroy-on-hidden>
        <template #contentRender="{ item }">
          <!-- 基本信息 -->
          <SpACard v-if="item.key === 'basic'" variant="borderless" class="user-view__card">
            <SpADescriptions :column="2" bordered size="small">
              <SpADescriptionsItem label="账号">{{ detail?.username || '-' }}</SpADescriptionsItem>
              <SpADescriptionsItem label="姓名">{{ detail?.name || '-' }}</SpADescriptionsItem>
              <SpADescriptionsItem label="昵称">{{ detail?.nickname || '-' }}</SpADescriptionsItem>
              <SpADescriptionsItem label="用户类型">{{ detail?.userTypeName || '-' }}</SpADescriptionsItem>
              <SpADescriptionsItem label="性别">{{ detail?.gender || '-' }}</SpADescriptionsItem>
              <SpADescriptionsItem label="手机号">{{ detail?.phoneNumber || '-' }}</SpADescriptionsItem>
              <SpADescriptionsItem label="邮箱">{{ detail?.email || '-' }}</SpADescriptionsItem>
              <SpADescriptionsItem label="生日">{{ detail?.birthdate || '-' }}</SpADescriptionsItem>
              <SpADescriptionsItem label="在职状态">{{ detail?.positionStatusName || '-' }}</SpADescriptionsItem>
              <SpADescriptionsItem label="状态">{{ detail?.statusName || '-' }}</SpADescriptionsItem>
              <SpADescriptionsItem label="创建时间">{{ detail?.createdAt || '-' }}</SpADescriptionsItem>
              <SpADescriptionsItem label="头像">
                <img v-if="resolvedAvatarUrl" :src="resolvedAvatarUrl" alt="头像" class="user-view__avatar" />
                <span v-else>-</span>
              </SpADescriptionsItem>
            </SpADescriptions>
          </SpACard>

          <!-- 权限数据 -->
          <SpACard v-else-if="item.key === 'rbac'" variant="borderless" class="user-view__card">
            <template v-if="detail?.rbacData">
              <SpADescriptions :column="1" bordered size="small" class="user-view__rbac-desc">
                <SpADescriptionsItem label="权限模型">{{ detail?.rbacModelName || detail?.rbacModel || '-' }}</SpADescriptionsItem>
                <template v-if="detail?.rbacModel === RBAC_MODELS.RBAC0">
                  <SpADescriptionsItem v-if="detail.rbacData.rbac0?.enterprise" label="所属企业">
                    {{ detail.rbacData.rbac0.enterprise.enterpriseName || detail.rbacData.rbac0.enterprise.socialCreditCode || '-' }}
                  </SpADescriptionsItem>
                  <SpADescriptionsItem v-else-if="detail.rbacData.rbac0?.organization" label="所属组织">
                    {{ detail.rbacData.rbac0.organization.label || '-' }}
                    <SpATag v-if="detail.rbacData.rbac0.organization.organizationTypeName" color="blue">
                      {{ detail.rbacData.rbac0.organization.organizationTypeName }}
                    </SpATag>
                  </SpADescriptionsItem>
                  <SpADescriptionsItem label="角色">
                    <SpASpace wrap>
                      <SpATag v-for="tag in nameTags(detail.rbacData.rbac0?.roleList)" :key="tag" color="blue">{{ tag }}</SpATag>
                      <span v-if="!nameTags(detail.rbacData.rbac0?.roleList).length">-</span>
                    </SpASpace>
                  </SpADescriptionsItem>
                  <SpADescriptionsItem label="岗位">
                    <SpASpace wrap>
                      <SpATag v-for="tag in nameTags(detail.rbacData.rbac0?.stationList)" :key="tag" color="blue">{{ tag }}</SpATag>
                      <span v-if="!nameTags(detail.rbacData.rbac0?.stationList).length">-</span>
                    </SpASpace>
                  </SpADescriptionsItem>
                </template>
                <template v-else-if="detail?.rbacModel === RBAC_MODELS.RBAC1">
                  <SpADescriptionsItem label="所属组织">
                    <SpASpace wrap>
                      <SpATag v-for="tag in nameTags(detail.rbacData.rbac1?.organizationList)" :key="tag" color="blue">{{ tag }}</SpATag>
                      <span v-if="!nameTags(detail.rbacData.rbac1?.organizationList).length">-</span>
                    </SpASpace>
                  </SpADescriptionsItem>
                  <SpADescriptionsItem label="角色">
                    <SpASpace wrap>
                      <SpATag v-for="tag in nameTags(detail.rbacData.rbac1?.roleList)" :key="tag" color="blue">{{ tag }}</SpATag>
                      <span v-if="!nameTags(detail.rbacData.rbac1?.roleList).length">-</span>
                    </SpASpace>
                  </SpADescriptionsItem>
                </template>
              </SpADescriptions>
              <template v-if="detail?.rbacModel === RBAC_MODELS.RBAC2">
                <SpATable
                  :columns="rbac2Columns"
                  :data-source="rbac2Rows"
                  :pagination="false"
                  size="small"
                  row-key="key"
                  class="user-view__rbac-table"
                >
                  <template #bodyCell="{ record, column }">
                    <template v-if="column.dataIndex === 'roles'">
                      <SpASpace wrap>
                        <SpATag v-for="tag in record.roles" :key="tag" color="blue">{{ tag }}</SpATag>
                      </SpASpace>
                    </template>
                    <template v-else-if="column.dataIndex === 'stations'">
                      <SpASpace wrap>
                        <SpATag v-for="tag in record.stations" :key="tag" color="blue">{{ tag }}</SpATag>
                      </SpASpace>
                    </template>
                  </template>
                </SpATable>
              </template>
            </template>
            <SpAEmpty v-else description="暂无权限数据" />
          </SpACard>

          <!-- 协议同意记录 -->
          <SpACard v-else-if="item.key === 'consents'" variant="borderless" class="user-view__card">
            <UserConsentRecords :user-id="detail?.id" />
          </SpACard>

          <!-- 附加信息 -->
          <SpACard v-else-if="item.key === 'custom'" variant="borderless" class="user-view__card">
            <SpADescriptions v-if="customRows.length" :column="1" bordered size="small">
              <SpADescriptionsItem v-for="row in customRows" :key="row.label" :label="row.label">
                <span class="user-view__custom-value">{{ row.value }}</span>
              </SpADescriptionsItem>
            </SpADescriptions>
            <SpAEmpty v-else description="暂无配置数据" />
          </SpACard>
        </template>
      </SpATabs>
    </div>
    <template #footer>
      <div class="user-view__footer">
        <SpAButton @click="handleClose">关闭</SpAButton>
      </div>
    </template>
  </SpADrawer>
</template>

<script lang="ts" setup>
  import { RBAC_MODELS } from '@/types/RBAC';
  import { getById } from '@/api/user';
  import { getTemplateFieldList } from '@/api/template';
  import { useAttachmentAccess } from '@/composables/use-attachment-access';
  import { toAttachmentReference } from '@/utils/attachment';
  import UserConsentRecords from './UserConsentRecords.vue';

  const props = defineProps<{ title: string; data?: Record<string, unknown>; open: boolean }>();
  const emit = defineEmits(['event']);

  interface InfoItem {
    id?: string | number;
    name?: string;
    label?: string;
    typeName?: string;
  }

  const drawerVisible = ref(false);
  const activeTab = ref('basic');
  const loading = ref(false);
  const detail = ref<Record<string, any> | null>(null);
  // 服务端 avatar 是结构化附件模型数组；展示统一走附件引用解析，兼容历史字符串存量。
  const { url: resolvedAvatarUrl } = useAttachmentAccess(() => toAttachmentReference(detail.value?.avatar));
  const templateFields = ref<Array<{ fieldCode: string; displayName: string }>>([]);
  let loadVersion = 0;

  const viewTabs = [
    { key: 'basic', label: '基本信息' },
    { key: 'rbac', label: '权限数据' },
    { key: 'consents', label: '协议同意记录' },
    { key: 'custom', label: '附加信息' },
  ];

  const rbac2Columns = [
    { title: '组织类别', dataIndex: 'orgType', width: 160 },
    { title: '组织', dataIndex: 'orgLabel', width: 240 },
    { title: '角色', dataIndex: 'roles', width: 250 },
    { title: '岗位', dataIndex: 'stations', width: 250 },
  ];

  // Info 数组 → 名称标签（RBAC0Data/RBAC1Data 的角色用 name，组织用 label）
  const nameTags = (list?: InfoItem[] | null): string[] =>
    (list ?? []).map((item) => String(item.name ?? item.label ?? '')).filter(Boolean);

  const rbac2Rows = computed(() => {
    const rbac2 = detail.value?.rbacData?.rbac2;
    const list = rbac2?.dataList ?? rbac2?.data ?? [];
    return (Array.isArray(list) ? list : []).filter(Boolean).map((row: any, index: number) => ({
      key: row.organization?.id ?? String(index),
      orgType: row.organization?.organizationTypeName ?? '',
      orgLabel: row.organization?.label ?? '',
      roles: (row.roleList ?? []).map((r: any) => r.name ?? ''),
      stations: (row.stationList ?? []).map((s: any) => s.name ?? ''),
    }));
  });

  // 附加信息：模板字段提供中文标签，customData 提供值
  const customRows = computed(() => {
    const data = detail.value?.customData ?? {};
    const fields = templateFields.value;
    if (!fields.length) return [];
    return fields
      .map((field) => {
        const raw = (data as Record<string, unknown>)[field.fieldCode];
        const text = raw === null || raw === undefined || raw === '' ? '-' : String(raw);
        return { label: field.displayName || field.fieldCode, value: text };
      })
      .filter((row) => row.value !== '-');
  });

  const loadDetail = async (data: Record<string, unknown> | undefined, requestVersion: number) => {
    const id = data?.id;
    if (typeof id !== 'string' && typeof id !== 'number') return;
    if (id === '') return;
    const result = await getById({ id });
    if (requestVersion !== loadVersion || !drawerVisible.value) return;
    detail.value = result ?? null;
    try {
      const fields = await getTemplateFieldList({ templateCode: 'user' });
      if (requestVersion !== loadVersion) return;
      templateFields.value = Array.isArray(fields) ? fields : [];
    } catch (_error) {
      // 附加信息标签加载失败不阻断其余 Tab，字段名兜底显示 fieldCode
      templateFields.value = [];
    }
  };

  const initializeForm = async (data: Record<string, unknown> | undefined) => {
    loadVersion += 1;
    const requestVersion = loadVersion;
    detail.value = null;
    templateFields.value = [];
    activeTab.value = 'basic';
    loading.value = true;
    try {
      await loadDetail(data, requestVersion);
    } finally {
      if (requestVersion === loadVersion) loading.value = false;
    }
  };

  const handleClose = () => {
    drawerVisible.value = false;
    loadVersion += 1;
    detail.value = null;
    emit('event', 'close');
  };

  watch(
    () => props.open,
    async (open) => {
      drawerVisible.value = open;
      if (open) await initializeForm(props.data);
      else loadVersion += 1;
    },
    { immediate: true },
  );
</script>

<style scoped lang="less">
  .user-view {
    padding: 16px 16px 24px;
  }
  /* Tabs 与内容同处 Drawer 的白底容器内：内容卡不再自带边框/圆角，避免与 tab 栏之间出现底色断层。 */
  .user-view__card {
    border: none;
    border-radius: 0;
    background: transparent;
  }
  .user-view__avatar {
    width: 64px;
    height: 64px;
    border-radius: 8px;
    object-fit: cover;
  }
  .user-view__rbac-desc {
    margin-bottom: 12px;
  }
  .user-view__rbac-table {
    margin-bottom: 8px;
  }
  .user-view__custom-value {
    white-space: pre-wrap;
    word-break: break-all;
  }
  .user-view__footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
</style>

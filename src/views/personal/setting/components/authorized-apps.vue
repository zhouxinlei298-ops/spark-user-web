<template>
  <section class="authorized-apps">
    <SectionHeading compact :title="translate('userSetting.security.authorization.title')">
      <template #actions>
        <SpATooltip :title="translate('userSetting.security.authorization.refresh')">
          <SpAButton size="small" :loading="Boolean(loading)" @click="loadAuthorizations">
            <template #icon>
              <SpIcon name="icon-refresh" />
            </template>
          </SpAButton>
        </SpATooltip>
      </template>
    </SectionHeading>

    <div class="authorization-toolbar">
      <SpAInputSearch
        v-model:value="searchKeyword"
        class="authorization-search"
        :placeholder="translate('userSetting.security.authorization.searchPlaceholder')"
        allow-clear
      />
      <SpASelect v-model:value="sortOrder" class="authorization-sort" :options="sortOptions" />
      <SpAPopconfirm
        :title="translate('userSetting.security.authorization.revokeBatchConfirm')"
        :ok-button-props="DANGER_OK_BUTTON_PROPS"
        @confirm="revokeSelected"
      >
        <SpAButton danger size="small" :loading="revokingSelected" :disabled="!selectedAppIds.length">
          {{ translate('userSetting.security.authorization.revokeSelected') }}
        </SpAButton>
      </SpAPopconfirm>
      <SpAPopconfirm
        :title="translate('userSetting.security.authorization.revokeAllTitle')"
        :description="translate('userSetting.security.authorization.revokeAllConfirm')"
        :ok-button-props="DANGER_OK_BUTTON_PROPS"
        :ok-text="translate('userSetting.security.authorization.revokeAll')"
        :cancel-text="translate('userSetting.cancel')"
        :disabled="!authorizations.length"
        @confirm="revokeAll"
      >
        <SpAButton danger size="small" :loading="revokingAll" :disabled="!authorizations.length">
          {{ translate('userSetting.security.authorization.revokeAll') }}
        </SpAButton>
      </SpAPopconfirm>
    </div>

    <SpATable
      v-if="visibleAuthorizations.length"
      :data-source="visibleAuthorizations"
      :loading="Boolean(loading)"
      :pagination="false"
      row-key="registeredClientId"
      size="small"
      :scroll="{ x: 720 }"
      :row-selection="rowSelection"
      :columns="migratedTableColumns4"
    >
      <template #bodyCell="{ record, column }">
        <template v-if="column.key === 'column_0_1'">
          {{ record.clientName || record.registeredClientId }}
        </template>
        <template v-if="column.key === 'column_1_2'">
          <SpASpace :size="4" wrap>
            <SpATag v-for="scope in record.authorizedScopes || []" :key="scope">
              {{ scope }}
            </SpATag>
            <span v-if="!record.authorizedScopes?.length">-</span>
          </SpASpace>
        </template>
        <template v-if="column.key === 'column_2_3'">
          {{ formatTime(record.updatedAt) }}
        </template>
        <template v-if="column.key === 'column_3_4'">
          <SpAPopconfirm
            :title="translate('userSetting.security.authorization.revokeConfirm')"
            :ok-button-props="DANGER_OK_BUTTON_PROPS"
            @confirm="revoke(record as any)"
          >
            <SpAButton type="primary" danger size="small" :loading="revokingAppId === record.registeredClientId"> 删除 </SpAButton>
          </SpAPopconfirm>
        </template>
      </template>
    </SpATable>
    <SpAEmpty
      v-else
      :description="
        translate(authorizations.length ? 'userSetting.security.authorization.noMatch' : 'userSetting.security.authorization.empty')
      "
    />
  </section>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { message as Message } from 'antdv-next';

  import { translate } from '@/locale';
  import useUser from '@/hooks/user';
  import { listMyAuthorizations, revokeMyAuthorization, revokeMyAuthorizations, type UserAuthorizationConsent } from '@/api/user';
  import { revokeAllMyAuthorizations } from '@/api/user-settings';
  import SectionHeading from './section-heading.vue';

  // Select 必须走 options 数据驱动：antdv-next 下子节点式 option 不产生选项。
  const sortOptions = computed(() => [
    { value: 'updated_desc', label: translate('userSetting.security.authorization.sort.updatedDesc') },
    { value: 'updated_asc', label: translate('userSetting.security.authorization.sort.updatedAsc') },
    { value: 'name_asc', label: translate('userSetting.security.authorization.sort.nameAsc') },
  ]);

  const migratedTableColumns4 = [
    {
      title: translate('userSetting.security.authorization.application'),
      dataIndex: 'clientName',
      width: 200,
      key: 'column_0_1',
    },
    {
      title: translate('userSetting.security.authorization.scopes'),
      width: 280,
      key: 'column_1_2',
    },
    {
      title: translate('userSetting.security.authorization.updatedAt'),
      width: 180,
      key: 'column_2_3',
    },
    {
      title: translate('userSetting.security.authorization.operation'),
      width: 100,
      align: 'center',
      fixed: 'right',
      key: 'column_3_4',
    },
  ] as any[];

  const CURRENT_APP_ID = 'master';
  const { logout } = useUser();
  const authorizations = ref<UserAuthorizationConsent[]>([]);
  const searchKeyword = ref('');
  const sortOrder = ref('updated_desc');
  const selectedAppIds = ref<string[]>([]);
  const loading = ref(false);
  const revokingAppId = ref('');
  const revokingSelected = ref(false);
  const revokingAll = ref(false);

  const visibleAuthorizations = computed(() => {
    const keyword = searchKeyword.value.trim().toLowerCase();
    const matched = authorizations.value.filter((item) => {
      if (!keyword) return true;
      const fields = [item.clientName, item.registeredClientId, ...(item.authorizedScopes || [])];
      return fields.some((field) => (field || '').toLowerCase().includes(keyword));
    });
    const time = (value?: string) => (value ? new Date(value).getTime() : 0);
    const name = (item: UserAuthorizationConsent) => (item.clientName || item.registeredClientId || '').toLowerCase();
    return [...matched].sort((left, right) => {
      if (sortOrder.value === 'updated_asc') return time(left.updatedAt) - time(right.updatedAt);
      if (sortOrder.value === 'name_asc') return name(left).localeCompare(name(right));
      return time(right.updatedAt) - time(left.updatedAt);
    });
  });

  const handleSelectionChange = (rowKeys: (string | number)[]) => {
    selectedAppIds.value = rowKeys.filter((rowKey): rowKey is string => typeof rowKey === 'string');
  };
  const rowSelection = computed(() => ({
    type: 'checkbox' as const,
    selectedRowKeys: selectedAppIds.value,
    width: 42,
    onChange: handleSelectionChange,
  }));

  const loadAuthorizations = async () => {
    loading.value = true;
    try {
      authorizations.value = await listMyAuthorizations();
    } finally {
      loading.value = false;
    }
  };

  const revoke = async (record: UserAuthorizationConsent) => {
    revokingAppId.value = record.registeredClientId;
    try {
      const revoked = await revokeMyAuthorization(record.registeredClientId);
      if (!revoked) {
        Message.warning(translate('userSetting.security.authorization.missing'));
        return;
      }
      Message.success(translate('userSetting.security.authorization.revokeSuccess'));
      if (record.registeredClientId === CURRENT_APP_ID) {
        await logout();
        return;
      }
      await loadAuthorizations();
    } finally {
      revokingAppId.value = '';
    }
  };

  const revokeSelected = async () => {
    if (!selectedAppIds.value.length) return;
    revokingSelected.value = true;
    try {
      const revokedCount = await revokeMyAuthorizations(selectedAppIds.value);
      if (revokedCount === selectedAppIds.value.length) {
        Message.success(translate('userSetting.security.authorization.revokeBatchSuccess'));
      } else {
        Message.warning(translate('userSetting.security.authorization.revokeBatchPartial'));
      }
      if (selectedAppIds.value.includes(CURRENT_APP_ID)) {
        await logout();
        return;
      }
      selectedAppIds.value = [];
      await loadAuthorizations();
    } finally {
      revokingSelected.value = false;
    }
  };

  const revokeAll = async () => {
    revokingAll.value = true;
    try {
      const revokedCount = await revokeAllMyAuthorizations();
      if (revokedCount > 0) {
        Message.success(translate('userSetting.security.authorization.revokeAllSuccess'));
      } else {
        Message.warning(translate('userSetting.security.authorization.revokeAllPartial'));
      }
      if (authorizations.value.some((authorization) => authorization.registeredClientId === CURRENT_APP_ID)) {
        await logout();
        return;
      }
      selectedAppIds.value = [];
      await loadAuthorizations();
    } finally {
      revokingAll.value = false;
    }
  };

  const formatTime = (value?: string) => (value ? new Date(value).toLocaleString() : '-');

  onMounted(() => {
    loadAuthorizations();
  });
</script>

<style scoped lang="less">
  .authorized-apps {
    margin-bottom: 24px;
  }

  .authorization-toolbar {
    display: flex;
    gap: 12px;
    align-items: center;
    margin-bottom: 12px;
  }

  .authorization-search {
    width: 240px;
  }

  .authorization-sort {
    width: 180px;
  }

  @media (max-width: 720px) {
    .authorization-toolbar {
      flex-wrap: wrap;
    }

    .authorization-search,
    .authorization-sort {
      width: 100%;
    }
  }
</style>

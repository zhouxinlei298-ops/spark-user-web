<template>
  <section class="session-manager">
    <SectionHeading compact :title="translate('userSetting.activity.sessions.currentTitle')">
      <template #actions>
        <SpATooltip :title="translate('userSetting.security.loginLogs.refresh')">
          <SpAButton size="small" :loading="Boolean(loading)" @click="loadSessions">
            <template #icon><SpIcon name="icon-refresh" /></template>
          </SpAButton>
        </SpATooltip>
      </template>
    </SectionHeading>

    <SettingRow
      v-if="currentSession"
      nested
      :title="deviceSummary(currentSession)"
      :description="sessionMeta(currentSession)"
      :status="{ text: translate('userSetting.activity.sessions.currentTag'), color: 'success' }"
    >
      <template #icon><SpIcon name="icon-desktop" /></template>
      <template #actions>
        <SpAPopconfirm
          :title="translate('userSetting.activity.sessions.revokeCurrentConfirm')"
          :ok-button-props="DANGER_OK_BUTTON_PROPS"
          @confirm="revokeCurrent"
        >
          <SpAButton type="text" danger size="small" :loading="revoking === currentSession.publicHandle">
            {{ translate('userSetting.activity.sessions.revokeCurrent') }}
          </SpAButton>
        </SpAPopconfirm>
      </template>
    </SettingRow>
    <SpASkeleton v-else-if="loading" class="current-session-skeleton" active avatar title :paragraph="{ rows: 1 }" />
    <SpAEmpty v-else :description="translate('userSetting.activity.sessions.loadFailed')" />

    <SectionHeading compact :title="translate('userSetting.activity.sessions.otherTitle')" style="padding-top: 10px">
      <template #actions>
        <SpAPopconfirm
          v-if="otherSessions.length"
          :title="translate('userSetting.activity.sessions.revokeOthersConfirm')"
          :ok-button-props="DANGER_OK_BUTTON_PROPS"
          @confirm="revokeOthers"
        >
          <SpAButton danger size="small" :loading="revokingOthers">
            {{ translate('userSetting.activity.sessions.revokeOthers') }}
          </SpAButton>
        </SpAPopconfirm>
      </template>
    </SectionHeading>

    <!-- 其他会话是一次性的小数据全量列表，PTable 不开分页，仅统一表格外观与列配置。 -->
    <SpTable v-if="otherSessions.length" :scrollbar="true" :data="otherSessions" :loading="Boolean(loading)" :config="sessionTableConfig">
      <template #deviceSummary="{ record }">{{ deviceSummary(record as any) }}</template>
      <template #maskedIpCell="{ record }">{{ record.maskedIp || '-' }}</template>
      <template #createdAtCell="{ record }">{{ formatTime(record.createdAt) }}</template>
      <template #lastActiveCell="{ record }">{{ formatTime(record.lastAccessedAt) }}</template>
      <template #operation="{ record }">
        <SpAPopconfirm
          :title="translate('userSetting.activity.sessions.revokeConfirm')"
          :ok-button-props="DANGER_OK_BUTTON_PROPS"
          @confirm="revokeOne(record as any)"
        >
          <SpAButton type="text" danger size="small" :loading="revoking === record.publicHandle">
            {{ translate('userSetting.activity.sessions.revoke') }}
          </SpAButton>
        </SpAPopconfirm>
      </template>
    </SpTable>
    <SpAEmpty v-else-if="!loading" :description="translate('userSetting.activity.sessions.noOtherSessions')" />

    <section class="sso-block">
      <SectionHeading compact :title="translate('userSetting.activity.sessions.ssoTitle')" />
      <SpAlert type="info" :title="translate('userSetting.activity.sessions.ssoDescription')" />
      <SpASpace class="sso-actions">
        <SpAPopconfirm
          :title="translate('userSetting.activity.sessions.ssoRevokeTitle')"
          :description="translate('userSetting.activity.sessions.ssoRevokeConfirm')"
          :ok-button-props="DANGER_OK_BUTTON_PROPS"
          :ok-text="translate('userSetting.activity.sessions.ssoRevoke')"
          :cancel-text="translate('userSetting.cancel')"
          @confirm="revokeSsoSessions"
        >
          <SpAButton danger size="small" :loading="revokingSso">
            {{ translate('userSetting.activity.sessions.ssoRevoke') }}
          </SpAButton>
        </SpAPopconfirm>
      </SpASpace>
    </section>
  </section>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { message as Message } from 'antdv-next';

  import { translate } from '@/locale';
  import useUser from '@/hooks/user';
  import { TableRecord } from '@/types';
  import {
    listMyBffSessions,
    revokeAllMySsoSessions,
    revokeMyBffSession,
    revokeMyOtherBffSessions,
    type BffSessionView,
  } from '@/api/security-sessions';
  import SectionHeading from './section-heading.vue';
  import SettingRow from './setting-row.vue';

  /**
   * 会话管理：BFF 应用会话（当前会话 + 其他设备会话）与登录用户所属租户 SSO 会话撤销。
   *
   * <p>两类会话语义不同、操作独立：BFF 会话撤销只退出本应用登录并撤销其持有的令牌；
   * SSO 会话撤销只影响登录用户所属租户下的单点登录状态，不触碰 BFF 会话、受信设备与其他租户。
   * 页面始终以服务端返回的 publicHandle 定位会话，不接触任何服务端会话标识。</p>
   */
  const { logout } = useUser();
  const sessions = ref<BffSessionView[]>([]);
  const loading = ref(false);
  const revoking = ref('');
  const revokingOthers = ref(false);
  const revokingSso = ref(false);

  const currentSession = computed(() => sessions.value.find((session) => session.current));
  const otherSessions = computed(() => sessions.value.filter((session) => !session.current));

  const sessionTableConfig = computed<TableRecord>(() => ({
    rowKey: 'publicHandle',
    fieldList: [
      {
        fieldCode: 'deviceSummary',
        fieldName: translate('userSetting.activity.sessions.device'),
        fieldType: 'slot',
        slotKey: 'deviceSummary',
        width: 200,
      },
      {
        fieldCode: 'maskedIp',
        fieldName: translate('userSetting.activity.sessions.ip'),
        fieldType: 'slot',
        slotKey: 'maskedIpCell',
        width: 140,
      },
      {
        fieldCode: 'createdAt',
        fieldName: translate('userSetting.activity.sessions.loginAt'),
        fieldType: 'slot',
        slotKey: 'createdAtCell',
        width: 170,
      },
      {
        fieldCode: 'lastAccessedAt',
        fieldName: translate('userSetting.activity.sessions.lastActiveAt'),
        fieldType: 'slot',
        slotKey: 'lastActiveCell',
        width: 170,
      },
      {
        fieldCode: 'operation',
        fieldName: translate('userSetting.activity.sessions.operation'),
        fieldType: 'slot',
        slotKey: 'operation',
        width: 90,
        align: 'right',
        fixed: 'right',
      },
    ],
  }));

  const loadSessions = async () => {
    loading.value = true;
    try {
      const result = await listMyBffSessions();
      // 当前会话置顶，其余按最近活跃倒序，由服务端保证，前端不再排序以免破坏语义。
      sessions.value = result?.sessions || [];
    } finally {
      loading.value = false;
    }
  };

  const deviceSummary = (session: BffSessionView) => {
    const parts = [session.browser, session.operatingSystem].filter(Boolean).join(' · ');
    if (!parts) return translate('userSetting.activity.sessions.unknownDevice');
    return session.mobile ? `${parts}（${translate('userSetting.activity.sessions.mobileTag')}）` : parts;
  };

  const formatTime = (value?: string | null) => (value ? new Date(value).toLocaleString() : '-');

  const sessionMeta = (session: BffSessionView) =>
    [session.maskedIp, `${translate('userSetting.activity.sessions.loginAt')}: ${formatTime(session.createdAt)}`]
      .filter(Boolean)
      .join(' · ');

  const revokeOne = async (session: BffSessionView) => {
    revoking.value = session.publicHandle;
    try {
      await revokeMyBffSession(session.publicHandle);
      Message.success(translate('userSetting.activity.sessions.revokeSuccess'));
      await loadSessions();
    } catch {
      Message.error(translate('userSetting.activity.sessions.revokeFailed'));
    } finally {
      revoking.value = '';
    }
  };

  const revokeCurrent = async () => {
    if (!currentSession.value) return;
    revoking.value = currentSession.value.publicHandle;
    try {
      await revokeMyBffSession(currentSession.value.publicHandle);
      // 撤销当前会话即本浏览器登出，走统一登出流程回登录页。
      await logout();
    } catch {
      Message.error(translate('userSetting.activity.sessions.revokeFailed'));
      revoking.value = '';
    }
  };

  const revokeOthers = async () => {
    revokingOthers.value = true;
    try {
      const result = await revokeMyOtherBffSessions();
      Message.success(`${translate('userSetting.activity.sessions.revokeOthersSuccess')}${result?.revoked ?? 0}`);
      await loadSessions();
    } catch {
      Message.error(translate('userSetting.activity.sessions.revokeFailed'));
    } finally {
      revokingOthers.value = false;
    }
  };

  const revokeSsoSessions = async () => {
    revokingSso.value = true;
    try {
      const revokedCount = await revokeAllMySsoSessions();
      if (revokedCount > 0) {
        Message.success(`${translate('userSetting.activity.sessions.ssoRevokeSuccess')}${revokedCount}`);
      } else {
        Message.warning(translate('userSetting.activity.sessions.ssoRevokeNone'));
      }
    } catch {
      Message.error(translate('userSetting.activity.sessions.ssoRevokeFailed'));
    } finally {
      revokingSso.value = false;
    }
  };

  onMounted(loadSessions);
</script>

<style scoped lang="less">
  .current-session-skeleton {
    display: block;
    margin: 12px 0;
  }

  .sso-block {
    margin-top: 28px;
  }

  .sso-actions {
    margin-top: 12px;
  }
</style>

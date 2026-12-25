<template>
  <section class="client-secret-management">
    <div class="client-secret-toolbar">
      <SpATypographyText>仅展示密钥提示和状态</SpATypographyText>
      <!-- 051 M3：轮换为高危降权按钮（默认样式），生成新密钥仍为主操作。 -->
      <SpAButton
        v-if="!builtInManagementClient"
        :type="hasHistory ? 'default' : 'primary'"
        :loading="Boolean(loading)"
        @click="openIssueDialog"
      >
        {{ hasHistory ? '轮换密钥' : '生成密钥' }}
      </SpAButton>
    </div>
    <!-- 内置客户端的密钥由部署配置管理：服务端对生成 / 轮换 / 吊销一律拒绝，这里只隐藏入口。 -->
    <SpAlert
      v-if="builtInManagementClient"
      class="client-secret-managed-hint"
      type="info"
      :show-icon="true"
      title="master 为管理端内置客户端，密钥由部署配置管理，不支持在此生成、轮换或吊销。"
    />
    <!-- 0014 到期治理：30 天内到期/已到期未轮换的生效密钥提示条（不自动改状态，只提示）。 -->
    <SpAlert v-if="expiredActiveCount > 0" class="client-secret-expiry-hint" type="error" :show-icon="true" :title="expiredActiveHint" />
    <SpAlert
      v-else-if="expiringActiveCount > 0"
      class="client-secret-expiry-hint"
      type="warning"
      :show-icon="true"
      :title="expiringActiveHint"
    />

    <SpATable
      :data-source="secrets"
      :loading="Boolean(loading)"
      :pagination="false"
      row-key="id"
      size="small"
      :columns="migratedTableColumns5"
    >
      <template #bodyCell="{ record, column }">
        <template v-if="column.key === 'column_0_1'"> ****{{ record.secretHint || '----' }} </template>
        <template v-if="column.key === 'column_1_2'">
          <SpATag :color="statusColor(record.status)">{{ statusLabel(record.status) }}</SpATag>
        </template>
        <template v-if="column.key === 'column_3_3'">
          <div>{{ record.expiresAt || '永不过期' }}</div>
          <div v-if="remainingLabel(record)" :class="['client-secret-remaining', remainingClass(record)]">
            {{ remainingLabel(record) }}
          </div>
        </template>
        <template v-if="column.key === 'column_4_4'">
          <span v-if="builtInManagementClient">—</span>
          <SpAPopconfirm
            v-else-if="record.status !== 'REVOKED'"
            title="吊销后密钥将不能再用于认证，是否继续？"
            :ok-button-props="DANGER_OK_BUTTON_PROPS"
            ok-text="吊销"
            @confirm="revoke(record.id)"
          >
            <SpAButton type="text" danger size="small">吊销</SpAButton>
          </SpAPopconfirm>
        </template>
      </template>
    </SpATable>

    <SpAModal v-model:open="issueVisible" :title="hasHistory ? '轮换客户端密钥' : '生成客户端密钥'" :footer="false" :mask-closable="false">
      <div class="credential-dialog">
        <div v-if="hasHistory" class="credential-steps">
          <span class="credential-step is-warning">影响说明</span>
          <i aria-hidden="true"></i>
          <span class="credential-step">MFA 验证</span>
          <i aria-hidden="true"></i>
          <span class="credential-step">执行结果</span>
        </div>
        <SpAlert
          v-if="hasHistory"
          type="warning"
          :show-icon="true"
          title="轮换影响面：旧密钥过渡为 RETIRING 并保留至其到期时间（原到期较晚则保留原到期，再受密钥最长寿命上限约束）；接入方需在窗口内切换新密钥，否则将认证失败。"
        />
        <div class="credential-form">
          <SpAForm :model="issueForm" layout="vertical">
            <SpAFormItem name="expiresAt" label="到期时间" required>
              <SpADatePicker v-model:value="issueForm.expiresAt" show-time value-format="YYYY-MM-DD HH:mm:ss" style="width: 100%" />
            </SpAFormItem>
          </SpAForm>
        </div>
        <div v-if="hasHistory" class="rotate-hint">误轮换可即时吊销新密钥回滚到旧密钥（旧密钥仍在其过渡到期前有效）。</div>
      </div>
      <div class="modal-actions">
        <SpAButton @click="issueVisible = false">取消</SpAButton>
        <SpAButton
          :type="hasHistory ? 'default' : 'primary'"
          :color="hasHistory ? 'danger' : undefined"
          :variant="hasHistory ? 'solid' : undefined"
          :loading="issuing"
          :disabled="!issueForm.expiresAt"
          @click="issueSecret"
        >
          {{ hasHistory ? '确认轮换' : '确认生成' }}
        </SpAButton>
      </div>
    </SpAModal>

    <SpAModal v-model:open="revealedVisible" title="新客户端密钥" :footer="false" :mask-closable="false" @cancel="clearRevealedSecret">
      <div class="credential-dialog">
        <SpAlert type="warning" :show-icon="true" title="请复制并安全保存，此密钥不会再次展示。" />
        <SpAlert
          v-if="rotatedOldExpiresAt"
          type="info"
          :show-icon="true"
          :title="`轮换完成：旧密钥仍可用至 ${rotatedOldExpiresAt}（到期后自动失效），请在窗口内替换接入方配置。`"
        />
        <div class="revealed-secret">
          <SpAInput :value="revealedSecret" readonly />
          <SpCopyText :text="revealedSecret" icon-only />
        </div>
      </div>
      <div class="modal-actions">
        <SpAButton type="primary" @click="clearRevealedSecret">我已保存</SpAButton>
      </div>
    </SpAModal>

    <MfaVerifyModal
      :flow="mfa.flow"
      @verify="mfa.handleVerify"
      @webauthn-verify="mfa.handleWebAuthnVerify"
      @cancel="mfa.handleCancel"
      @resend="mfa.handleResend"
      @method-change="mfa.handleMethodChange"
      @bound="mfa.handleBound"
      @expired-retry="mfa.handleExpiredRetry"
      @failed-retry="mfa.handleFailedRetry"
    />
  </section>
</template>

<script lang="ts" setup>
  import { computed, reactive, ref, watchEffect } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { message as Message } from 'antdv-next';
  import {
    MANAGEMENT_CLIENT_APP_ID,
    generateApplicationClientSecret,
    listApplicationClientSecrets,
    revokeApplicationClientSecret,
    rotateApplicationClientSecret,
    type ApplicationClientSecretIssueRequest,
    type ApplicationClientSecretIssueResult,
    type ApplicationClientSecretView,
  } from '@/api/application';
  import { SENSITIVE_OPERATION_SCENES } from '@/api/sensitive-operation';
  import MfaVerifyModal from '@/components/MfaVerifyModal/index.vue';
  import { useMfaAction } from '@/composables/useMfaAction';

  const migratedTableColumns5 = [
    {
      title: '密钥提示',
      dataIndex: 'secretHint',
      width: 160,
      key: 'column_0_1',
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 120,
      key: 'column_1_2',
    },
    {
      title: '签发时间',
      dataIndex: 'issuedAt',
      width: 190,
      key: 'column_2_3',
    },
    {
      title: '到期时间',
      dataIndex: 'expiresAt',
      width: 190,
      key: 'column_3_3',
    },
    {
      title: '操作',
      width: 100,
      align: 'right',
      key: 'column_4_4',
    },
  ] as any[];

  const props = defineProps<{ open: boolean; data: string }>();

  const mfa = useMfaAction();

  const loading = ref(false);
  const issuing = ref(false);
  const issueVisible = ref(false);
  const revealedVisible = ref(false);
  const revealedSecret = ref('');
  const secrets = ref<ApplicationClientSecretView[]>([]);
  const issueForm = reactive<{ expiresAt?: string }>({ expiresAt: undefined });
  const hasHistory = computed(() => secrets.value.length > 0);
  // 精确匹配即可：别名变体由服务端按库中规范标识拒绝，前端不承担该判定。
  const builtInManagementClient = computed(() => props.data === MANAGEMENT_CLIENT_APP_ID);

  // ---- 0014 到期治理：剩余天数 / 到期提示条 / 轮换旧密钥实际到期提示 ----
  const DAY_MS = 24 * 60 * 60 * 1000;
  const REMIND_WINDOW_DAYS = 30;

  const parseDateTime = (value?: string) => (value ? new Date(value.replace(' ', 'T')).getTime() : NaN);

  const remainingOf = (record: ApplicationClientSecretView) => {
    const due = parseDateTime(record.expiresAt);
    if (Number.isNaN(due)) {
      return null;
    }
    const diffDays = (due - Date.now()) / DAY_MS;
    if (diffDays <= 0) {
      return { days: 0, expired: true };
    }
    return { days: Math.ceil(diffDays), expired: false };
  };

  const remainingLabel = (record: ApplicationClientSecretView) => {
    const remaining = remainingOf(record);
    if (!remaining) {
      return '';
    }
    return remaining.expired ? '已到期' : `剩余 ${remaining.days} 天`;
  };

  const remainingClass = (record: ApplicationClientSecretView) => {
    const remaining = remainingOf(record);
    if (!remaining) {
      return '';
    }
    if (remaining.expired || remaining.days <= 7) {
      return 'is-danger';
    }
    if (remaining.days <= REMIND_WINDOW_DAYS) {
      return 'is-warning';
    }
    return 'is-normal';
  };

  const activeSecrets = computed(() => secrets.value.filter((secret) => secret.status === 'ACTIVE'));
  const expiredActiveCount = computed(() => activeSecrets.value.filter((secret) => remainingOf(secret)?.expired).length);
  const expiringActiveCount = computed(
    () =>
      activeSecrets.value
        .map((secret) => remainingOf(secret))
        .filter((remaining) => remaining && !remaining.expired && remaining.days <= REMIND_WINDOW_DAYS).length,
  );
  const earliestExpiringDate = computed(() => {
    const dates = secrets.value
      .filter((secret) => secret.status === 'ACTIVE' && secret.expiresAt)
      .map((secret) => secret.expiresAt as string);
    if (dates.length === 0) {
      return '';
    }
    return dates.reduce((left, right) => (parseDateTime(left) <= parseDateTime(right) ? left : right));
  });
  const expiredActiveHint = computed(() => `${expiredActiveCount.value} 把生效密钥已到期仍未轮换，应用认证将失败，请尽快轮换。`);
  const expiringActiveHint = computed(
    () => `${expiringActiveCount.value} 把生效密钥将在 ${REMIND_WINDOW_DAYS} 天内到期（最早 ${earliestExpiringDate.value}），请及时轮换。`,
  );

  const rotatedOldExpiresAt = ref('');

  const loadSecrets = async () => {
    if (!props.data) {
      return;
    }
    loading.value = true;
    try {
      secrets.value = await listApplicationClientSecrets(props.data);
    } finally {
      loading.value = false;
    }
  };

  const openIssueDialog = () => {
    issueForm.expiresAt = undefined;
    issueVisible.value = true;
  };

  const issueSecret = async () => {
    if (!issueForm.expiresAt) {
      Message.warning('到期时间不能为空');
      return;
    }
    issuing.value = true;
    try {
      const rotating = hasHistory.value;
      const action = rotating ? rotateApplicationClientSecret : generateApplicationClientSecret;
      // runWithMfa 的 Promise 在整条流（挑战→验证→静默执行）结束后 resolve；
      // params 必须与请求体同源同值（expiresAt 为空时请求体与哈希声明均不含该键）。
      const request: ApplicationClientSecretIssueRequest = {
        appId: props.data,
        expiresAt: issueForm.expiresAt,
      };
      const mfaParams: Record<string, string> = { appId: request.appId };
      if (request.expiresAt) {
        mfaParams.expiresAt = request.expiresAt;
      }
      const result = await mfa.runWithMfa<ApplicationClientSecretIssueResult>({
        scene: rotating ? SENSITIVE_OPERATION_SCENES.CLIENT_SECRET_ROTATE : SENSITIVE_OPERATION_SCENES.CLIENT_SECRET_GENERATE,
        operationReference: request.appId,
        params: mfaParams,
        action: () => action(request),
      });
      if (result) {
        issueVisible.value = false;
        revealedSecret.value = result.secret;
        revealedVisible.value = true;
        await loadSecrets();
        // 轮换完成后提示旧密钥的实际到期日（服务端已写 max(原到期, 轮换+宽限)），接入方据此安排切换。
        if (rotating) {
          const retiring = secrets.value.find((secret) => secret.status === 'RETIRING');
          rotatedOldExpiresAt.value = retiring?.expiresAt || '';
        }
        Message.success(rotating ? '密钥已轮换' : '密钥已生成');
      }
    } finally {
      issuing.value = false;
    }
  };

  const revoke = async (id: number) => {
    // Popconfirm 确认保留在外层；吊销走 MFA 步进验证，params 与吊销目标一致。
    const result = await mfa.runWithMfa<boolean>({
      scene: SENSITIVE_OPERATION_SCENES.CLIENT_SECRET_REVOKE,
      operationReference: String(id),
      params: { id: String(id) },
      action: () => revokeApplicationClientSecret(id),
    });
    if (result) {
      await loadSecrets();
      Message.success('密钥已吊销');
    }
  };

  const clearRevealedSecret = () => {
    revealedSecret.value = '';
    rotatedOldExpiresAt.value = '';
    revealedVisible.value = false;
  };

  const statusColor = (status: ApplicationClientSecretView['status']) => {
    if (status === 'ACTIVE') return 'success';
    if (status === 'RETIRING') return 'orange';
    return 'red';
  };

  const statusLabel = (status: ApplicationClientSecretView['status']) => {
    if (status === 'ACTIVE') return '生效中';
    if (status === 'RETIRING') return '过渡中';
    return '已吊销';
  };

  watchEffect(() => {
    if (props.open) {
      loadSecrets();
    }
  });
</script>

<style scoped lang="less">
  .client-secret-management {
    min-width: 0;
  }

  .client-secret-toolbar,
  .modal-actions,
  .revealed-secret {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .client-secret-toolbar {
    justify-content: space-between;
    margin-bottom: 16px;
  }

  .client-secret-managed-hint {
    margin-bottom: 16px;
  }

  .client-secret-expiry-hint {
    margin-bottom: 16px;
  }

  .client-secret-remaining {
    margin-top: 2px;
    font-size: 12px;
    line-height: 1.4;

    &.is-danger {
      color: var(--sp-color-text-danger);
      font-weight: 600;
    }

    &.is-warning {
      color: var(--sp-color-text-warning, #d46b08);
    }

    &.is-normal {
      color: var(--sp-color-text-tertiary);
    }
  }

  .credential-dialog {
    display: grid;
    gap: 16px;
    padding: 16px;
    background: var(--sp-color-fill-subtle);
    border-radius: var(--sp-border-radius-block);
  }

  .credential-steps {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;

    i {
      flex: 1;
      height: 1px;
      background: var(--sp-color-border-default);
    }
  }

  .credential-step.is-warning {
    color: var(--sp-color-text-danger);
    font-weight: 600;
  }

  .credential-form {
    padding-top: 4px;
  }

  .modal-actions {
    justify-content: flex-end;
    margin-top: 20px;
  }

  .revealed-secret {
    margin-top: 16px;
  }
  .rotate-hint {
    margin-top: 8px;
    color: var(--sp-color-text-secondary, rgba(0, 0, 0, 0.65));
    font-size: 12px;
    line-height: 1.6;
  }
</style>

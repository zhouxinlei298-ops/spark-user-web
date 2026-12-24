<template>
  <div class="data-protection-page">
    <SpAlert type="info" show-icon title="保护模式、数据状态和任务进度以服务端为准。页面不推断租户、不提交数据状态，也不展示密钥或明文。" />

    <SpACard title="保护运行模式">
      <SpASpin :spinning="modeLoading">
        <template v-if="modeStatus">
          <SpADescriptions :column="3" bordered size="small">
            <SpADescriptionsItem label="治理范围"> {{ modeStatus.scopeType }} / {{ modeStatus.scopeId }} </SpADescriptionsItem>
            <SpADescriptionsItem label="能力状态">
              <SpATag :color="modeStatus.featureStatus === 'ENABLED' ? 'success' : 'default'">
                {{ modeStatus.featureStatus === 'ENABLED' ? '已启用' : '已关闭' }}
              </SpATag>
            </SpADescriptionsItem>
            <SpADescriptionsItem label="运行模式">
              <SpATag :color="modeStatus.runtimeMode === 'PROTECTED' ? 'success' : 'default'">
                {{ protectionRuntimeModeLabel(modeStatus.runtimeMode) }}
              </SpATag>
            </SpADescriptionsItem>
            <SpADescriptionsItem label="数据状态">
              <SpATag :color="protectionDataStateColor(modeStatus.dataState)">
                {{ protectionDataStateLabel(modeStatus.dataState) }}
              </SpATag>
            </SpADescriptionsItem>
            <SpADescriptionsItem label="模式版本">{{ modeStatus.modeVersion }}</SpADescriptionsItem>
            <SpADescriptionsItem label="最近切换">
              {{ modeStatus.switchedAt || '-' }}
            </SpADescriptionsItem>
          </SpADescriptions>

          <div class="mode-actions">
            <SpASpace wrap>
              <SpATooltip :title="encryptDisabledReason || '将明文字段批量转换为保护态'">
                <SpAButton
                  type="primary"
                  :disabled="!canCreateEncrypt"
                  :loading="taskActionLoading === 'create'"
                  @click="openTaskModal('ENCRYPT')"
                >
                  创建一键加密
                </SpAButton>
              </SpATooltip>
              <SpATooltip :title="decryptDisabledReason || '将保护态字段批量还原为明文'">
                <SpAButton :disabled="!canCreateDecrypt" :loading="taskActionLoading === 'create'" @click="openTaskModal('DECRYPT')">
                  创建一键解密
                </SpAButton>
              </SpATooltip>
              <SpAButton :loading="modeLoading" @click="refreshAll">刷新</SpAButton>
            </SpASpace>
            <span v-if="activeTask" class="mode-hint">当前租户已有活动任务，任务结束后才能创建新任务。</span>
            <span v-else-if="encryptDisabledReason || decryptDisabledReason" class="mode-hint">
              {{ dataStateHint }}
            </span>
          </div>
        </template>
        <SpAEmpty v-else description="尚未读取到保护运行模式" />
      </SpASpin>
    </SpACard>

    <SpACard v-if="task" :title="`当前保护任务 · ${task.operationDescription || protectionOperationLabel(task.operationType)}`">
      <template #extra>
        <SpATag :color="protectionTaskStatusColor(task.status)">
          {{ task.statusDescription || protectionTaskStatusLabel(task.status) }}
        </SpATag>
      </template>

      <SpAlert
        v-if="task.status === 'READY_TO_SWITCH'"
        type="info"
        show-icon
        class="task-alert"
        title="任务已完成数据转换并通过校验。确认切换后，服务端才会执行模式版本 CAS 并完成任务。"
      />
      <SpAlert
        v-else-if="task.status === 'FAILED' || task.status === 'ROLLBACK_REQUIRED'"
        type="error"
        show-icon
        class="task-alert"
        title="任务失败或需要回滚，请结合字段失败原因和服务端日志处理后再创建新任务。"
      />
      <SpAlert
        v-else-if="task.status === 'PRECHECK_FAILED'"
        type="error"
        show-icon
        class="task-alert"
        title="模式切换预检失败，当前模式保持不变；请处理失败原因后重新创建任务。"
      />
      <SpAlert
        v-else-if="task.failureCount > 0 || task.isolationCount > 0"
        type="warning"
        show-icon
        class="task-alert"
        title="任务存在失败或隔离记录，请查看字段进度；存在失败字段时不会进入待切换状态。"
      />

      <SpADescriptions :column="4" bordered size="small" class="task-summary">
        <SpADescriptionsItem label="任务 ID">{{ task.taskId }}</SpADescriptionsItem>
        <SpADescriptionsItem label="任务版本">{{ task.version }}</SpADescriptionsItem>
        <SpADescriptionsItem label="执行实例">{{ task.ownerInstance || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="开始时间">{{ task.startedAt || '-' }}</SpADescriptionsItem>
        <SpADescriptionsItem label="完成时间">{{ task.finishedAt || '-' }}</SpADescriptionsItem>
      </SpADescriptions>

      <div class="task-metrics">
        <SpAStatistic title="总数" :value="task.totalCount || 0" show-group-separator />
        <SpAStatistic title="成功" :value="task.successCount || 0" show-group-separator />
        <SpAStatistic title="失败" :value="task.failureCount || 0" show-group-separator />
        <SpAStatistic title="隔离" :value="task.isolationCount || 0" show-group-separator />
      </div>

      <div class="task-actions">
        <SpASpace wrap>
          <SpAPopconfirm
            v-if="isProtectionTaskRunning(task.status)"
            title="暂停会在当前批次边界生效，确认暂停任务？"
            @confirm="changeTaskState('pause')"
          >
            <SpAButton :loading="taskActionLoading === 'pause'">暂停</SpAButton>
          </SpAPopconfirm>
          <SpAButton
            v-if="isProtectionTaskPaused(task.status)"
            :loading="taskActionLoading === 'resume'"
            @click="changeTaskState('resume')"
          >
            恢复
          </SpAButton>
          <SpAPopconfirm
            v-if="isProtectionTaskCancellable(task.status)"
            title="取消同样在批次边界生效，确认取消任务？"
            :ok-button-props="DANGER_OK_BUTTON_PROPS"
            @confirm="changeTaskState('cancel')"
          >
            <SpAButton danger :loading="taskActionLoading === 'cancel'">取消</SpAButton>
          </SpAPopconfirm>
          <SpAButton v-if="switchTarget" type="primary" :loading="taskActionLoading === 'switch'" @click="openSwitchModal">
            确认切换到{{ protectionRuntimeModeLabel(switchTarget.runtimeMode) }}
          </SpAButton>
        </SpASpace>
      </div>

      <SpATable :data-source="task.fields || []" :pagination="false" row-key="fieldCode" size="small" :columns="fieldColumns">
        <template #bodyCell="{ record, column }">
          <template v-if="column.key === 'fieldState'">
            <SpATag :color="protectionDataStateColor((record as ProtectionTaskField).dataState)">
              {{ protectionDataStateLabel((record as ProtectionTaskField).dataState) }}
            </SpATag>
          </template>
          <template v-else-if="column.key === 'fieldCompleted'">
            <SpATag :color="(record as ProtectionTaskField).completed ? 'success' : 'processing'">
              {{ (record as ProtectionTaskField).completed ? '已完成' : '进行中' }}
            </SpATag>
          </template>
          <template v-else-if="column.key === 'fieldFailureReason'">
            {{ (record as ProtectionTaskField).failureReasonCode || '-' }}
          </template>
        </template>
      </SpATable>
    </SpACard>

    <SpAModal
      v-model:open="taskModalVisible"
      :title="`创建${taskOperationLabel}`"
      :confirm-loading="taskActionLoading === 'create'"
      ok-text="创建任务"
      @ok="submitTask"
    >
      <SpAForm :model="taskForm" layout="vertical">
        <SpAFormItem label="操作类型">
          <SpAInput :value="taskOperationLabel" disabled />
        </SpAFormItem>
        <SpAFormItem label="原因码" required extra="审计追踪用途：从常用码选择或自定义，保存后不可修改。">
          <SpAInput
            v-model:value="taskForm.reasonCode"
            :max-length="REASON_CODE_MAX_LENGTH"
            allow-clear
            placeholder="如 PROTECTION_INITIAL_ENABLE"
          />
          <SpASpace v-if="!taskForm.reasonCode" wrap class="reason-quick-picks">
            <SpATag v-for="code in taskReasonCodeOptions" :key="code" class="reason-quick-pick" @click="taskForm.reasonCode = code">
              {{ code }}
            </SpATag>
          </SpASpace>
        </SpAFormItem>
        <SpAFormItem label="审批人">
          <SpAInput v-model:value="taskForm.approvedBy" :max-length="128" allow-clear placeholder="可选" />
        </SpAFormItem>
      </SpAForm>
    </SpAModal>

    <SpAModal
      v-model:open="switchModalVisible"
      title="确认切换保护运行模式"
      :confirm-loading="taskActionLoading === 'switch'"
      ok-text="确认切换"
      @ok="submitSwitch"
    >
      <SpAlert
        type="warning"
        show-icon
        class="switch-alert"
        title="切换只会在服务端预检通过且模式版本未变化时生效；预检失败时保持当前模式。"
      />
      <SpAForm :model="switchForm" layout="vertical">
        <SpAFormItem label="待确认任务">
          <SpAInput :value="task?.taskId || '-'" disabled />
        </SpAFormItem>
        <SpAFormItem label="当前模式版本">
          <SpAInput :value="String(modeStatus?.modeVersion ?? '-')" disabled />
        </SpAFormItem>
        <SpAFormItem label="目标运行模式">
          <SpAInput :value="switchTarget ? protectionRuntimeModeLabel(switchTarget.runtimeMode) : '-'" disabled />
        </SpAFormItem>
        <SpAFormItem label="目标能力状态" required>
          <SpASelect v-model:value="switchForm.featureStatus" :options="featureStatusOptions" placeholder="请选择目标能力状态" />
        </SpAFormItem>
        <SpAFormItem label="原因码" required extra="审计追踪用途：从常用码选择或自定义。">
          <SpAInput
            v-model:value="switchForm.reasonCode"
            :max-length="REASON_CODE_MAX_LENGTH"
            allow-clear
            placeholder="如 CONFIRM_PROTECTION_SWITCH"
          />
          <SpASpace v-if="!switchForm.reasonCode" wrap class="reason-quick-picks">
            <SpATag v-for="code in switchReasonCodeOptions" :key="code" class="reason-quick-pick" @click="switchForm.reasonCode = code">
              {{ code }}
            </SpATag>
          </SpASpace>
        </SpAFormItem>
        <SpAFormItem label="审批人">
          <SpAInput v-model:value="switchForm.approvedBy" :max-length="128" allow-clear placeholder="可选" />
        </SpAFormItem>
      </SpAForm>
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
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { useRoute, useRouter } from 'vue-router';
  import { message as Message } from 'antdv-next';

  import {
    cancelProtectionTask,
    createProtectionTask,
    getProtectionMode,
    getProtectionTask,
    pauseProtectionTask,
    resumeProtectionTask,
    switchProtectionMode,
    type ProtectionFeatureStatus,
    type ProtectionModeStatus,
    type ProtectionOperationType,
    type ProtectionTask,
    type ProtectionTaskField,
  } from '@/api/data-protection';
  import { SENSITIVE_OPERATION_SCENES } from '@/api/sensitive-operation';
  import MfaVerifyModal from '@/components/MfaVerifyModal/index.vue';
  import { useMfaAction } from '@/composables/useMfaAction';
  import {
    isProtectionTaskActive,
    isProtectionTaskCancellable,
    isProtectionTaskPaused,
    isProtectionTaskRunning,
    isProtectionTaskTerminal,
    protectionDataStateColor,
    protectionDataStateLabel,
    protectionOperationLabel,
    protectionRuntimeModeLabel,
    protectionTaskStatusColor,
    protectionTaskStatusLabel,
    resolveProtectionSwitchTarget,
  } from './protection-status';

  const mfa = useMfaAction();

  const POLL_INTERVAL_MS = 2000;

  const route = useRoute();
  const router = useRouter();

  const fieldColumns = [
    { title: '主体', dataIndex: 'ownerType', width: 130, key: 'fieldOwnerType' },
    { title: '保护字段', dataIndex: 'fieldCode', width: 220, key: 'fieldCode' },
    { title: '数据状态', width: 100, key: 'fieldState' },
    { title: '总数', dataIndex: 'totalCount', width: 82, key: 'fieldTotalCount' },
    { title: '已处理', dataIndex: 'processedCount', width: 90, key: 'fieldProcessedCount' },
    { title: '成功', dataIndex: 'successCount', width: 82, key: 'fieldSuccessCount' },
    { title: '失败', dataIndex: 'failureCount', width: 82, key: 'fieldFailureCount' },
    { title: '隔离', dataIndex: 'isolationCount', width: 82, key: 'fieldIsolationCount' },
    { title: '游标', dataIndex: 'cursorRecordId', width: 110, key: 'fieldCursorRecordId' },
    { title: '完成状态', width: 100, key: 'fieldCompleted' },
    { title: '失败原因', width: 180, key: 'fieldFailureReason' },
  ] as any[];

  const featureStatusOptions = [
    { label: '启用保护能力', value: 'ENABLED' },
    { label: '关闭保护能力', value: 'DISABLED' },
  ];

  const modeStatus = ref<ProtectionModeStatus>();
  const modeLoading = ref(false);
  const task = ref<ProtectionTask>();
  const taskActionLoading = ref('');

  const taskModalVisible = ref(false);
  const taskForm = reactive({
    operationType: 'ENCRYPT' as ProtectionOperationType,
    reasonCode: '',
    approvedBy: '',
  });

  const switchModalVisible = ref(false);
  const switchForm = reactive({
    featureStatus: 'ENABLED' as ProtectionFeatureStatus,
    reasonCode: '',
    approvedBy: '',
  });

  let pollTimer: number | undefined;
  let taskRequestPending = false;

  const taskOperationLabel = computed(() => protectionOperationLabel(taskForm.operationType));
  const activeTask = computed(() => (isProtectionTaskActive(task.value?.status) ? task.value : undefined));
  const switchTarget = computed(() => resolveProtectionSwitchTarget(task.value));

  // 原因码长度对齐任务表 reason_code varchar(64)；常用码仅快捷填充，仍允许自定义（后端只校验非空）。
  const REASON_CODE_MAX_LENGTH = 64;
  const taskReasonCodeOptions = ['PROTECTION_INITIAL_ENABLE', 'PROTECTION_REKEY', 'COMPLIANCE_REQUIREMENT'];
  const switchReasonCodeOptions = ['CONFIRM_PROTECTION_SWITCH', 'OPS_MAINTENANCE', 'COMPLIANCE_REQUIREMENT'];

  // 任务方向须与当前数据状态匹配：已保护无可加密数据、明文无可解密数据、转换中两者均不可建。
  const currentDataState = computed(() => modeStatus.value?.dataState);
  const encryptDisabledReason = computed(() => {
    if (activeTask.value) return '当前租户已有活动任务，任务结束后才能创建新任务';
    if (currentDataState.value === 'PROTECTED') return '数据状态为「已保护」：全部字段已加密，无可加密数据；如需重新加密请先创建一键解密';
    if (currentDataState.value === 'CONVERTING') return '数据状态转换中，暂不能创建任务';
    return '';
  });
  const decryptDisabledReason = computed(() => {
    if (activeTask.value) return '当前租户已有活动任务，任务结束后才能创建新任务';
    if (currentDataState.value === 'PLAIN') return '数据状态为「明文」：没有已保护字段可解密';
    if (currentDataState.value === 'CONVERTING') return '数据状态转换中，暂不能创建任务';
    return '';
  });
  const canCreateEncrypt = computed(() => !encryptDisabledReason.value);
  const canCreateDecrypt = computed(() => !decryptDisabledReason.value);
  const dataStateHint = computed(() => {
    // 明文/已保护的原因文案自带数据状态前缀，重复拼接会渲染两遍前缀。
    const reason = encryptDisabledReason.value || decryptDisabledReason.value;
    if (reason.startsWith('数据状态为「')) {
      return reason;
    }
    const label = protectionDataStateLabel(currentDataState.value);
    return `数据状态为「${label}」：${reason}`;
  });

  const stopPolling = () => {
    if (pollTimer !== undefined) {
      window.clearInterval(pollTimer);
      pollTimer = undefined;
    }
  };

  let loadTask: (taskId?: string, silent?: boolean) => Promise<void>;

  const startPolling = () => {
    stopPolling();
    if (task.value && !isProtectionTaskTerminal(task.value.status)) {
      pollTimer = window.setInterval(() => {
        loadTask(task.value?.taskId, true).catch(() => undefined);
      }, POLL_INTERVAL_MS);
    }
  };

  const applyTask = (nextTask: ProtectionTask) => {
    task.value = nextTask;
    startPolling();
  };

  loadTask = async (taskId?: string, silent = false) => {
    if (!taskId || taskRequestPending) return;
    taskRequestPending = true;
    try {
      applyTask(await getProtectionTask(taskId));
    } catch {
      if (!silent) {
        stopPolling();
      }
    } finally {
      taskRequestPending = false;
    }
  };

  const loadMode = async () => {
    modeLoading.value = true;
    try {
      modeStatus.value = await getProtectionMode();
    } finally {
      modeLoading.value = false;
    }
  };

  const refreshAll = async () => {
    await Promise.all([loadMode(), loadTask(task.value?.taskId, true)]);
  };

  const openTaskModal = (operationType: ProtectionOperationType) => {
    // 与按钮一致的兜底守卫：状态不允许的方向直接拦截
    if (operationType === 'ENCRYPT' && !canCreateEncrypt.value) {
      Message.warning(encryptDisabledReason.value);
      return;
    }
    if (operationType === 'DECRYPT' && !canCreateDecrypt.value) {
      Message.warning(decryptDisabledReason.value);
      return;
    }
    taskForm.operationType = operationType;
    taskForm.reasonCode = '';
    taskForm.approvedBy = '';
    taskModalVisible.value = true;
  };

  const submitTask = async () => {
    if (!taskForm.reasonCode.trim()) {
      Message.warning('请输入原因码');
      return;
    }
    taskActionLoading.value = 'create';
    try {
      // 051 M2：全量加解密任务创建需步进验证（reasonCode 参与哈希；approvedBy 是载荷不参与）。
      const created = await mfa.runWithMfa<Awaited<ReturnType<typeof createProtectionTask>>>({
        scene: SENSITIVE_OPERATION_SCENES.DATA_PROTECTION_TASK_CREATE,
        operationReference: taskForm.operationType,
        params: {
          operationType: taskForm.operationType,
          reasonCode: taskForm.reasonCode.trim(),
        },
        action: () =>
          createProtectionTask({
            operationType: taskForm.operationType,
            reasonCode: taskForm.reasonCode.trim(),
            approvedBy: taskForm.approvedBy.trim() || undefined,
          }),
      });
      if (created === undefined) {
        return;
      }
      applyTask(created);
      taskModalVisible.value = false;
      await router.replace({ query: { ...route.query, taskId: created.taskId } });
      Message.success('保护任务已创建');
    } catch {
      // 请求层统一提示错误；保留弹窗便于修正原因码后重试。
    } finally {
      taskActionLoading.value = '';
    }
  };

  const changeTaskState = async (action: 'pause' | 'resume' | 'cancel') => {
    if (!task.value) return;
    taskActionLoading.value = action;
    try {
      const actions = {
        pause: pauseProtectionTask,
        resume: resumeProtectionTask,
        cancel: cancelProtectionTask,
      };
      applyTask(await actions[action](task.value.taskId));
      const successMessages = {
        pause: '暂停请求已提交',
        resume: '任务已恢复',
        cancel: '取消请求已提交',
      };
      Message.success(successMessages[action]);
    } catch {
      // 请求层统一提示错误；页面保持服务端最后一次返回状态。
    } finally {
      taskActionLoading.value = '';
    }
  };

  const openSwitchModal = () => {
    if (!switchTarget.value) return;
    switchForm.featureStatus = switchTarget.value.featureStatus;
    switchForm.reasonCode = '';
    switchForm.approvedBy = '';
    switchModalVisible.value = true;
  };

  const submitSwitch = async () => {
    if (!task.value || !switchTarget.value || !modeStatus.value) return;
    if (!switchForm.reasonCode.trim()) {
      Message.warning('请输入原因码');
      return;
    }
    const expectedVersion = modeStatus.value?.modeVersion;
    const target = switchTarget.value;
    const currentTaskId = task.value?.taskId;
    if (expectedVersion === undefined || !target || !currentTaskId) {
      return;
    }
    taskActionLoading.value = 'switch';
    try {
      // 051 M2：保护运行模式切换需步进验证（expectedVersion/featureStatus/runtimeMode/taskId 参与哈希）。
      const switched = await mfa.runWithMfa<Awaited<ReturnType<typeof switchProtectionMode>>>({
        scene: SENSITIVE_OPERATION_SCENES.DATA_PROTECTION_MODE_SWITCH,
        operationReference: currentTaskId,
        params: {
          expectedVersion: String(expectedVersion),
          featureStatus: switchForm.featureStatus,
          runtimeMode: target.runtimeMode,
          taskId: currentTaskId,
        },
        action: () =>
          switchProtectionMode({
            expectedVersion,
            featureStatus: switchForm.featureStatus,
            runtimeMode: target.runtimeMode,
            taskId: currentTaskId,
            operationType: target.operationType,
            reasonCode: switchForm.reasonCode.trim(),
            approvedBy: switchForm.approvedBy.trim() || undefined,
          }),
      });
      if (switched === undefined) {
        return;
      }
      modeStatus.value = switched;
      switchModalVisible.value = false;
      await loadTask(currentTaskId);
      Message.success('保护运行模式已切换');
    } catch {
      // 预检或 CAS 失败时服务端保持旧模式，页面刷新后以服务端状态为准。
      await loadMode();
    } finally {
      taskActionLoading.value = '';
    }
  };

  watch(
    () => route.query.taskId,
    (taskId) => {
      if (typeof taskId === 'string' && taskId !== task.value?.taskId) {
        loadTask(taskId, true).catch(() => undefined);
      }
    },
  );

  onMounted(async () => {
    await loadMode();
    const taskId = typeof route.query.taskId === 'string' ? route.query.taskId : undefined;
    if (taskId) {
      await loadTask(taskId, true);
    }
  });

  onUnmounted(stopPolling);
</script>

<style scoped lang="less">
  .data-protection-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .mode-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 16px;
  }

  .mode-hint {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .task-alert {
    margin-bottom: 12px;
  }

  .task-summary {
    margin: 12px 0;
  }

  .task-metrics {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
    margin-bottom: 16px;
  }

  .task-actions {
    margin-bottom: 16px;
  }

  .switch-alert {
    margin-bottom: 12px;
  }

  @media (max-width: 992px) {
    .mode-actions {
      align-items: flex-start;
      flex-direction: column;
    }

    .task-metrics {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  .reason-quick-picks {
    margin-top: 6px;
  }
  .reason-quick-pick {
    cursor: pointer;
    user-select: none;
  }
</style>

<template>
  <div class="signing-key-page">
    <SpAlert
      type="info"
      show-icon
      title="平台 IAM 签名密钥仅展示元数据。激活替换 Key 时，同算法当前 ACTIVE Key 会在同一事务内自动退役； RETIRED Key 仅受控回滚激活，REVOKED
      是不可恢复终态。"
    />

    <SpACard>
      <div class="table-toolbar">
        <SpASpace>
          <SpAButton type="primary" :loading="Boolean(loading)" @click="fetchData">刷新</SpAButton>
        </SpASpace>
        <SpAButton type="primary" @click="openPublishModal">发布签名密钥</SpAButton>
      </div>

      <SpATable
        :data-source="records"
        :loading="Boolean(loading)"
        :pagination="false"
        :scroll="{ x: 1520 }"
        row-key="id"
        size="small"
        :columns="migratedTableColumns11"
      >
        <template #bodyCell="{ record, column }">
          <template v-if="column.key === 'column_4_1'">
            <SpATag :color="stateColor(record.state)">{{ stateLabel(record.state) }}</SpATag>
          </template>
          <template v-if="column.key === 'column_8_2'">
            {{ record.retiredAt || record.revokedAt || '-' }}
          </template>
          <template v-if="column.key === 'column_10_3'">
            <SpASpace :size="4">
              <SpAButton
                v-if="record.state === 'PUBLISHED' || record.state === 'RETIRED'"
                type="text"
                size="small"
                @click="openLifecycleAction(record as any, 'activate')"
              >
                激活
              </SpAButton>
              <SpATooltip v-if="record.state === 'ACTIVE'" title="先激活替换 Key；旧 ACTIVE Key 会自动退役。">
                <SpAButton type="text" size="small" disabled>退役</SpAButton>
              </SpATooltip>
              <SpAButton
                v-if="record.state === 'PUBLISHED' || record.state === 'RETIRED'"
                type="text"
                danger
                size="small"
                @click="openLifecycleAction(record as any, 'revoke')"
              >
                撤销
              </SpAButton>
              <SpATag v-if="record.state === 'REVOKED'" color="default">终态</SpATag>
            </SpASpace>
          </template>
        </template>
      </SpATable>
    </SpACard>

    <SpAModal v-model:open="publishVisible" title="发布签名密钥" :width="620" :footer="false">
      <SpAForm :model="publishForm" layout="vertical">
        <SpAFormItem label="Key ID" required>
          <SpAInput v-model:value="publishForm.keyId" :max-length="128" allow-clear placeholder="如 platform-rs256-2026-08" />
        </SpAFormItem>
        <SpAFormItem label="原因码" required>
          <SpAInput v-model:value="publishForm.reasonCode" :max-length="128" allow-clear placeholder="如 PUBLISH_ROTATION_2026_08" />
        </SpAFormItem>
        <SpAFormItem label="私有 JWK 文件" required>
          <SpAUpload
            :show-upload-list="false"
            :max-count="1"
            accept=".json,application/json"
            :disabled="publishSubmitting"
            :before-upload="handlePrivateJwkBeforeUpload"
          >
            <SpAButton :disabled="publishSubmitting">
              <template #icon><SpIcon name="UploadOutlined" /></template>
              {{ hasPrivateJwk ? '重新选择私有 JWK 文件' : '选择私有 JWK 文件' }}
            </SpAButton>
          </SpAUpload>
          <div v-if="hasPrivateJwk" class="jwk-status" :class="{ 'jwk-status--error': jwkKeyIdMismatch }">
            <SpIcon :name="jwkKeyIdMismatch ? 'CloseCircleOutlined' : 'CheckCircleOutlined'" class="jwk-status__icon" />
            <span class="jwk-status__text">
              <template v-if="jwkKeyIdMismatch">
                文件中的 kid（{{ privateJwkKeyId }}）与 Key ID 不一致，请修改 Key ID 或重新选择文件
              </template>
              <template v-else>
                已校验 {{ privateJwkFileName }} · kid {{ privateJwkKeyId }} · {{ privateJwkKty }} · {{ privateJwkAlg }}
              </template>
            </span>
            <SpAButton type="link" size="small" :disabled="publishSubmitting" @click="resetPrivateJwk">移除</SpAButton>
          </div>
          <div class="field-help">仅本次发布请求临时读取；页面不显示私钥内容（仅显示文件名与校验结果），不缓存、不持久化。</div>
        </SpAFormItem>
      </SpAForm>
      <div class="modal-footer">
        <SpAButton :disabled="publishSubmitting" @click="publishVisible = false">取消</SpAButton>
        <SpAButton type="primary" :loading="publishSubmitting" :disabled="!publishValid" @click="submitPublish"> 发布 </SpAButton>
      </div>
    </SpAModal>

    <SpAModal v-model:open="lifecycleVisible" :title="lifecycleTitle" :width="560" :footer="false">
      <SpAlert v-if="lifecycleTarget" type="warning" show-icon class="lifecycle-alert" :title="lifecycleWarning" />
      <SpAForm v-if="lifecycleTarget" :model="lifecycleForm" layout="vertical">
        <SpAFormItem label="当前状态版本">
          <SpAInput :value="String(lifecycleTarget.stateVersion)" disabled />
        </SpAFormItem>
        <SpAFormItem label="原因码" required>
          <SpAInput
            v-model:value="lifecycleForm.reasonCode"
            :max-length="128"
            allow-clear
            :placeholder="lifecycleAction === 'activate' && lifecycleTarget.state === 'RETIRED' ? 'ROLLBACK_xxx' : 'LIFECYCLE_xxx'"
          />
        </SpAFormItem>
      </SpAForm>
      <div class="modal-footer">
        <SpAButton :disabled="lifecycleSubmitting" @click="lifecycleVisible = false">取消</SpAButton>
        <SpAButton
          :type="lifecycleAction === 'revoke' ? 'default' : 'primary'"
          :danger="lifecycleAction === 'revoke'"
          :loading="lifecycleSubmitting"
          :disabled="!lifecycleValid"
          @click="submitLifecycleAction"
        >
          {{ lifecycleAction === 'revoke' ? '确认撤销' : '确认激活' }}
        </SpAButton>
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
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, reactive, ref, watch } from 'vue';
  import { message as Message } from 'antdv-next';
  import {
    activateSigningKey,
    listSigningKeys,
    publishSigningKey,
    revokeSigningKey,
    type SigningKeyRecord,
    type SigningKeyState,
  } from '@/api/signing-key';
  import { SENSITIVE_OPERATION_SCENES } from '@/api/sensitive-operation';
  import MfaVerifyModal from '@/components/MfaVerifyModal/index.vue';
  import { useMfaAction } from '@/composables/useMfaAction';

  const migratedTableColumns11 = [
    {
      title: '发行方',
      dataIndex: 'issuer',
      width: 220,
      key: 'column_0_1',
    },
    {
      title: 'Key ID',
      dataIndex: 'keyId',
      width: 190,
      key: 'column_1_1',
    },
    {
      title: '类型',
      dataIndex: 'keyType',
      width: 90,
      key: 'column_2_1',
    },
    {
      title: '算法',
      dataIndex: 'algorithm',
      width: 130,
      key: 'column_3_1',
    },
    {
      title: '状态',
      width: 110,
      key: 'column_4_1',
    },
    {
      title: '版本',
      dataIndex: 'stateVersion',
      width: 80,
      align: 'center',
      key: 'column_5_2',
    },
    {
      title: '发布时间',
      dataIndex: 'publishedAt',
      width: 170,
      key: 'column_6_2',
    },
    {
      title: '激活时间',
      dataIndex: 'activatedAt',
      width: 170,
      key: 'column_7_2',
    },
    {
      title: '退役 / 撤销时间',
      width: 170,
      key: 'column_8_2',
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      width: 170,
      key: 'column_9_3',
    },
    {
      title: '操作',
      width: 250,
      fixed: 'right',
      key: 'column_10_3',
    },
  ] as any[];

  const STABLE_CODE_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;
  const PRIVATE_KEY_TYPES = ['RSA', 'EC', 'OKP'];

  const loading = ref(false);
  const records = ref<SigningKeyRecord[]>([]);
  const publishVisible = ref(false);
  const publishSubmitting = ref(false);
  const hasPrivateJwk = ref(false);
  // 仅存元数据：文件名、kid、kty、alg 可安全展示；私钥内容本身绝不进入响应式状态。
  const privateJwkFileName = ref('');
  const privateJwkKeyId = ref('');
  const privateJwkKty = ref('');
  const privateJwkAlg = ref('');
  const publishForm = reactive({
    keyId: '',
    reasonCode: '',
  });
  // 私钥内容保存在非响应式变量中，避免进入 Vue 响应式系统 / 组件实例暴露面。
  let privateJwk = '';

  type LifecycleAction = 'activate' | 'revoke';
  const lifecycleVisible = ref(false);
  const lifecycleSubmitting = ref(false);
  const lifecycleAction = ref<LifecycleAction>('activate');
  const lifecycleTarget = ref<SigningKeyRecord>();
  const lifecycleForm = reactive({
    reasonCode: '',
  });

  const mfa = useMfaAction();

  const jwkKeyIdMismatch = computed(() => hasPrivateJwk.value && privateJwkKeyId.value !== publishForm.keyId);

  const publishValid = computed(
    () =>
      STABLE_CODE_PATTERN.test(publishForm.keyId) &&
      STABLE_CODE_PATTERN.test(publishForm.reasonCode) &&
      hasPrivateJwk.value &&
      !jwkKeyIdMismatch.value,
  );

  const lifecycleTitle = computed(() => (lifecycleAction.value === 'revoke' ? '撤销签名密钥' : '激活签名密钥'));

  const lifecycleWarning = computed(() => {
    if (!lifecycleTarget.value) return '';
    if (lifecycleAction.value === 'revoke') {
      return '撤销后该 Key 不再参与签名或 JWKS 输出，且不能重新激活。';
    }
    if (lifecycleTarget.value.state === 'RETIRED') {
      return 'RETIRED Key 受控回滚必须使用 ROLLBACK_ 前缀原因码；激活后会替换当前同算法 ACTIVE Key。';
    }
    return '激活后该 Key 用于签名，同算法当前 ACTIVE Key 会自动转为 RETIRED 并继续输出公钥。';
  });

  const lifecycleValid = computed(() => {
    if (!STABLE_CODE_PATTERN.test(lifecycleForm.reasonCode) || !lifecycleTarget.value) {
      return false;
    }
    return !(
      lifecycleAction.value === 'activate' &&
      lifecycleTarget.value.state === 'RETIRED' &&
      !lifecycleForm.reasonCode.startsWith('ROLLBACK_')
    );
  });

  const fetchData = async () => {
    loading.value = true;
    try {
      records.value = (await listSigningKeys()) || [];
    } catch {
      // 请求拦截器负责展示错误。
    } finally {
      loading.value = false;
    }
  };

  const openPublishModal = () => {
    publishVisible.value = true;
  };

  function resetPrivateJwk() {
    privateJwk = '';
    hasPrivateJwk.value = false;
    privateJwkFileName.value = '';
    privateJwkKeyId.value = '';
    privateJwkKty.value = '';
    privateJwkAlg.value = '';
  }

  const resetPublishState = () => {
    publishForm.keyId = '';
    publishForm.reasonCode = '';
    resetPrivateJwk();
  };

  const readPrivateKeyFile = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || '').trim());
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });

  function isRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function parsePrivateJwk(content: string): { kid: string; kty: string; alg: string } | null {
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      return null;
    }
    if (!isRecord(parsed)) return null;
    const valid =
      typeof parsed.kty === 'string' &&
      PRIVATE_KEY_TYPES.includes(parsed.kty) &&
      typeof parsed.alg === 'string' &&
      typeof parsed.d === 'string' &&
      parsed.d.length > 0 &&
      typeof parsed.kid === 'string' &&
      parsed.kid.length > 0;
    if (!valid) return null;
    return { kid: parsed.kid as string, kty: parsed.kty as string, alg: parsed.alg as string };
  }

  /**
   * 读取并校验私有 JWK。
   *
   * 注意：这里必须先读取传入的 file 再清理上一次的状态。历史实现先清空 DOM input.value，
   * 而清空 value 会同时清掉 files 列表，导致随后 input.files[0] 为 undefined 直接 return，
   * 表现为「选完文件后控件回到未选择、按钮仍不可用、且没有任何提示」。
   */
  const ingestPrivateJwkFile = async (file: File) => {
    resetPrivateJwk();
    try {
      const content = await readPrivateKeyFile(file);
      const parsedJwk = parsePrivateJwk(content);
      if (!parsedJwk) {
        Message.error('私有 JWK 无效：必须是单个私有 JWK，且 kid、kty、alg、私钥参数完整。');
        return;
      }
      privateJwk = content;
      hasPrivateJwk.value = true;
      privateJwkFileName.value = file.name;
      privateJwkKeyId.value = parsedJwk.kid;
      privateJwkKty.value = parsedJwk.kty;
      privateJwkAlg.value = parsedJwk.alg;
    } catch {
      Message.error('私有 JWK 文件读取失败。');
    }
  };

  /** a-upload 的上传前钩子：只做本地读取与校验，始终阻止真实上传请求。 */
  const handlePrivateJwkBeforeUpload = (file: File) => {
    ingestPrivateJwkFile(file).catch(() => undefined);
    return false;
  };

  const submitPublish = async () => {
    if (!publishValid.value) return;
    publishSubmitting.value = true;
    try {
      // runWithMfa 的 Promise 在整条流结束后 resolve；params 与发布请求体同源同值（§4.2）。
      const request = {
        keyId: publishForm.keyId,
        reasonCode: publishForm.reasonCode,
        privateJwk,
      };
      const result = await mfa.runWithMfa<SigningKeyRecord>({
        scene: SENSITIVE_OPERATION_SCENES.SIGNING_KEY_PUBLISH,
        operationReference: request.keyId,
        params: { keyId: request.keyId, reasonCode: request.reasonCode },
        action: () => publishSigningKey(request),
      });
      if (result) {
        Message.success('签名密钥已发布。');
        publishVisible.value = false;
        await fetchData();
      }
    } catch {
      // 请求拦截器负责展示错误；无论成功失败都立即清理私钥。
    } finally {
      resetPrivateJwk();
      publishSubmitting.value = false;
    }
  };

  const openLifecycleAction = (record: SigningKeyRecord, action: LifecycleAction) => {
    lifecycleTarget.value = { ...record };
    lifecycleAction.value = action;
    lifecycleForm.reasonCode = '';
    lifecycleVisible.value = true;
  };

  const resetLifecycleState = () => {
    lifecycleTarget.value = undefined;
    lifecycleForm.reasonCode = '';
  };

  const submitLifecycleAction = async () => {
    const target = lifecycleTarget.value;
    if (!target || !lifecycleValid.value) return;
    lifecycleSubmitting.value = true;
    const activating = lifecycleAction.value === 'activate';
    const command = {
      stateVersion: target.stateVersion,
      reasonCode: lifecycleForm.reasonCode,
    };
    try {
      // stateVersion 缺省时请求体与哈希声明均不含该键；params 与生命周期请求体同源同值。
      const mfaParams: Record<string, string> = { id: String(target.id) };
      if (command.stateVersion != null) {
        mfaParams.stateVersion = String(command.stateVersion);
      }
      mfaParams.reasonCode = command.reasonCode;
      const result = await mfa.runWithMfa<SigningKeyRecord>({
        scene: activating ? SENSITIVE_OPERATION_SCENES.SIGNING_KEY_ACTIVATE : SENSITIVE_OPERATION_SCENES.SIGNING_KEY_REVOKE,
        operationReference: String(target.id),
        params: mfaParams,
        action: () => (activating ? activateSigningKey(target.id, command) : revokeSigningKey(target.id, command)),
      });
      if (result) {
        if (activating) {
          Message.success('签名密钥已激活。');
        } else {
          Message.success('签名密钥已撤销。');
        }
        lifecycleVisible.value = false;
        await fetchData();
      }
    } catch {
      // 请求拦截器负责展示错误。
    } finally {
      lifecycleSubmitting.value = false;
    }
  };

  const stateColor = (state: SigningKeyState) => {
    const colors: Record<SigningKeyState, string> = {
      PUBLISHED: 'orange',
      ACTIVE: 'success',
      RETIRED: 'blue',
      REVOKED: 'red',
    };
    return colors[state] || 'default';
  };

  const stateLabel = (state: SigningKeyState) => {
    const labels: Record<SigningKeyState, string> = {
      PUBLISHED: '已发布',
      ACTIVE: '激活',
      RETIRED: '已退役',
      REVOKED: '已撤销',
    };
    return labels[state] || state;
  };

  watch(publishVisible, (open) => {
    if (!open) {
      resetPublishState();
    }
  });

  watch(lifecycleVisible, (open) => {
    if (!open) {
      resetLifecycleState();
    }
  });

  onMounted(() => {
    fetchData();
  });
</script>

<style scoped lang="less">
  .signing-key-page {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .table-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .jwk-status {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 6px;
    font-size: 12px;
    line-height: 20px;
    color: var(--sp-color-text-tertiary);

    &--error {
      color: var(--sp-danger-6);
    }

    &__icon {
      flex: none;
    }

    &__text {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .ant-btn {
      height: 20px;
      padding: 0;
    }
  }

  .field-help {
    margin-top: 4px;
    font-size: 12px;
    color: var(--sp-color-text-tertiary);
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  .lifecycle-alert {
    margin-bottom: 16px;
  }
</style>

<template>
  <SpAModal v-model:open="modalVisible" :width="680" title="桶检查" :footer="null" @cancel="handleClose">
    <SpAlert
      type="info"
      show-icon
      title="业务附件和公共资源可使用公有或私有桶；私有桶验证为可选检查，审计用途启用前必须通过。"
      description="供应商管理 API 未集成时，连接或私有桶检查成功不能代替账号最小权限验收。"
    />
    <div class="bucket-summary">
      <p>配置：{{ config?.name }}</p>
      <p>当前版本：{{ config?.revision }}</p>
      <p v-if="status">
        最近任务：{{ status.operationType }} · {{ status.status }}
        {{ status.currentRevision ? '' : '（配置已变化，结果失效）' }}
      </p>
      <p v-else>尚无检查记录。</p>
      <p v-if="status?.result">
        桶存在：{{ status.result.bucketExists ? '是' : '未确认' }}；私有访问：{{
          status.result.privateBucketVerified ? '已验证' : '未验证'
        }}；原因码：{{ status.result.errorCode || '无' }}
      </p>
    </div>
    <SpASpace class="bucket-actions">
      <SpAButton :loading="loading" @click="loadStatus">刷新结果</SpAButton>
      <SpAButton type="primary" :loading="saving" @click="check('CONNECT')">连接检查</SpAButton>
      <SpAButton type="primary" :loading="saving" @click="check('VERIFY_BUCKET')">私有桶验证</SpAButton>
      <SpAButton :loading="saving" @click="check('CREATE_BUCKET')">创建私有桶</SpAButton>
    </SpASpace>
  </SpAModal>
</template>

<script lang="ts" setup>
  import { ref, watchEffect } from 'vue';
  import { message as Message } from 'antdv-next';
  import { latestBucketCheck, saveBucketCheck, type OssBucketCheckStatus, type OssStorageConfig } from '@/api/oss-storage';

  const props = defineProps({
    open: { type: Boolean, required: true },
    config: { type: Object as () => OssStorageConfig | null, required: false, default: () => null },
  });
  const emit = defineEmits(['event']);
  const modalVisible = ref(props.open);
  const status = ref<OssBucketCheckStatus | null>(null);
  const loading = ref(false);
  const saving = ref(false);

  async function loadStatus() {
    if (!props.config) return;
    loading.value = true;
    try {
      status.value = await latestBucketCheck(props.config.id);
    } finally {
      loading.value = false;
    }
  }

  async function check(operationType: string) {
    if (!props.config) return;
    saving.value = true;
    try {
      status.value = await saveBucketCheck(props.config.id, props.config.revision, operationType);
      Message.success('检查任务已保存，等待服务端执行');
    } catch {
      // 请求层负责展示后端错误。
    } finally {
      saving.value = false;
    }
  }

  function handleClose() {
    emit('event', 'close');
    status.value = null;
  }

  watchEffect(() => {
    modalVisible.value = props.open;
    if (props.open) {
      status.value = null;
      if (props.config) {
        loadStatus();
      }
    }
  });
</script>

<style scoped lang="less">
  .bucket-summary {
    margin: 16px 0;
    color: var(--sp-color-text-secondary);
  }
  .bucket-actions {
    margin-bottom: 16px;
  }
</style>

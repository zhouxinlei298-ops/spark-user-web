<template>
  <SpACard variant="borderless" class="template-card">
    <template #extra>
      <SpASpace>
        <SpAButton :loading="loading" @click="handleReload">刷新</SpAButton>
        <SpAButton type="primary" :loading="saving" :disabled="!dirty" @click="handleSave">保存</SpAButton>
      </SpASpace>
    </template>
    <SpAlert v-if="notice" :message="notice" :type="noticeType" show-icon class="template-notice" closable @close="notice = ''" />
    <SpAlert
      v-if="templateMissing"
      message="尚未配置平台级初始化模板，当前展示内置契约占位；保存后将成为激活模板"
      type="info"
      show-icon
      class="template-notice"
    />
    <SpAlert
      v-else-if="templateDisabled"
      message="模板已停用，新租户引导回落内置契约；当前展示的是该模板已保存内容，重新启用并保存即恢复"
      type="warning"
      show-icon
      class="template-notice"
    />
    <SpAForm layout="vertical">
      <SpARow :gutter="16">
        <SpACol :span="8">
          <SpAFormItem label="模板编码">
            <SpAInput v-model:value="form.templateCode" disabled />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="8">
          <SpAFormItem label="模板名称">
            <SpAInput v-model:value="form.templateName" placeholder="内置标准初始化模板" />
          </SpAFormItem>
        </SpACol>
        <SpACol :span="8">
          <SpAFormItem label="启用">
            <SpASwitch v-model:checked="form.status" />
            <SpATypographyText type="secondary" class="switch-hint"> 停用后新租户引导回落内置契约 </SpATypographyText>
          </SpAFormItem>
        </SpACol>
      </SpARow>
      <SpAFormItem label="初始化计划内容（JSON，结构对齐 TenantBootstrapPlan）">
        <SpAceEditor v-model="form.content" lang="json" height="420px" />
      </SpAFormItem>
      <SpATypographyText type="secondary">
        版本 {{ form.version }} · 保存时后端执行引导契约校验（分组非空、引用完整、禁内置密码与环境地址），校验失败拒绝保存。
      </SpATypographyText>
    </SpAForm>
  </SpACard>
</template>

<script lang="ts" setup>
  import { computed, onMounted, ref } from 'vue';
  import { getBootstrapTemplate, updateBootstrapTemplate } from '@/api/tenant';
  import type { TenantBootstrapTemplateManage } from '@/api/tenant';

  defineOptions({ name: 'PlatformTenantBootstrapTemplate' });

  const loading = ref(false);
  const saving = ref(false);
  const notice = ref('');
  const noticeType = ref<'success' | 'error'>('success');
  const form = ref<TenantBootstrapTemplateManage>({
    templateCode: 'standard',
    templateName: '',
    content: '',
    status: true,
    version: 0,
  });
  // 停用/未配置区分：GET 对不存在行返回 version=0（内置契约占位），对停用行返回真实版本
  // （002 演练 L-21）。两者都展示内置契约回落内容，但提示语义不同。
  const templateMissing = computed(() => !form.value.status && !form.value.version);
  const templateDisabled = computed(() => !form.value.status && Boolean(form.value.version));
  const baseline = ref('');
  // 启停开关也参与脏检查：仅切换「启用」时保存按钮要可用（002 演练 F-5 修复）。
  const baselineStatus = ref(true);
  const baselineName = ref('');

  const dirty = computed(
    () =>
      form.value.content !== baseline.value ||
      Boolean(form.value.status) !== baselineStatus.value ||
      (form.value.templateName || '') !== baselineName.value,
  );

  const handleReload = async () => {
    loading.value = true;
    try {
      const result = await getBootstrapTemplate();
      form.value = { ...result };
      // 停用态 GET 回落 classpath 展示时不带模板名；预填默认名，保证恢复启用的保存能过契约（002 F-6）。
      if (!form.value.templateName) {
        form.value.templateName = '内置标准初始化模板';
      }
      baseline.value = result.content;
      baselineStatus.value = Boolean(result.status);
      baselineName.value = form.value.templateName || '';
    } finally {
      loading.value = false;
    }
  };

  const handleSave = async () => {
    try {
      JSON.parse(form.value.content);
    } catch {
      notice.value = '初始化计划内容不是合法 JSON，请修正后保存';
      noticeType.value = 'error';
      return;
    }
    saving.value = true;
    try {
      await updateBootstrapTemplate({ ...form.value });
      notice.value = '租户初始化模板已保存，新租户引导将使用本模板';
      noticeType.value = 'success';
      await handleReload();
    } catch {
      // 请求层负责错误呈现（契约校验失败等）。
    } finally {
      saving.value = false;
    }
  };

  onMounted(handleReload);
</script>

<style scoped lang="less">
  .template-card {
    min-height: var(--route-content-min-height, 60vh);
  }

  .template-notice {
    margin-bottom: 16px;
  }

  .switch-hint {
    margin-left: 12px;
  }
</style>

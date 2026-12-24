<template>
  <div class="preview-scroll">
    <SpAlert v-if="previewing" class="step-alert" type="info" show-icon title="正在生成初始化预览..." />
    <SpADescriptions v-else-if="preview" class="step-descriptions" :column="1" bordered size="small">
      <SpADescriptionsItem label="租户">{{ preview.tenantName }}</SpADescriptionsItem>
      <SpADescriptionsItem label="租户ID">{{ preview.tenantId || '提交时自动生成' }}</SpADescriptionsItem>
      <SpADescriptionsItem label="管理员">{{ preview.adminUsername }}</SpADescriptionsItem>
      <SpADescriptionsItem label="初始角色">{{ preview.roleCount }} 个</SpADescriptionsItem>
      <SpADescriptionsItem label="OSS">{{ preview.ossEnabled ? '初始化授权' : '不启用' }}</SpADescriptionsItem>
    </SpADescriptions>
    <template v-if="preview">
      <SpATypographyTitle :level="5" class="section-title">应用初始化</SpATypographyTitle>
      <SpATable
        class="step-table"
        :data-source="preview.applications"
        :columns="previewApplicationColumns"
        :pagination="false"
        size="small"
      />
      <SpATypographyTitle :level="5" class="section-title">数据模板</SpATypographyTitle>
      <div v-for="template in preview.templates" :key="template.templateCode" class="preview-row">
        <SpATag>{{ template.templateName }}</SpATag>
        <span>{{ template.fieldCount }} 个字段</span>
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
  import type { TenantBootstrapPreview } from '@/api/tenant';

  defineProps<{ previewing: boolean; preview?: TenantBootstrapPreview }>();

  const previewApplicationColumns = [
    { title: '类型', dataIndex: 'appType', width: 110 },
    { title: '应用名称', dataIndex: 'appName', width: 180, ellipsis: true },
    { title: '登录回调', dataIndex: 'redirectUri', ellipsis: true },
    { title: '注销回调', dataIndex: 'logoutRedirectUri', ellipsis: true },
  ];
</script>

<style scoped>
  .preview-scroll {
    max-height: 420px;
    overflow-y: auto;
    padding-right: 4px;
  }

  .step-alert {
    margin-bottom: 16px;
  }

  .step-descriptions {
    margin-bottom: 8px;
  }

  .section-title {
    margin: 18px 0 10px;
  }

  .step-table {
    margin-bottom: 4px;
  }

  .preview-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
  }
</style>

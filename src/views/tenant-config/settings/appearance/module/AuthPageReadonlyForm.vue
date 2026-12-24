<template>
  <section class="preview-card" :aria-label="`${pageLabel}只读预览`">
    <SpAlert type="info" :closable="false"
      ><template #title> 这是{{ pageLabel }}的管理员只读预览；不会读取 interaction_id，也不能提交认证或授权操作。 </template></SpAlert
    >

    <h2 v-if="pageKind !== 'login'" class="preview-title">{{ pageLabel }}</h2>

    <SpAForm :model="{}" layout="vertical" disabled>
      <template v-if="pageKind === 'register'">
        <SpAFormItem label="注册方式">
          <SpARadioGroup :model-value="'password'" disabled>
            <SpARadio value="password">账号密码</SpARadio>
            <SpARadio value="email">邮箱验证码</SpARadio>
          </SpARadioGroup>
        </SpAFormItem>
        <SpAFormItem label="账号"><SpAInput placeholder="仅预览" /></SpAFormItem>
        <SpAFormItem label="密码"><SpAInputPassword placeholder="仅预览" /></SpAFormItem>
        <SpAFormItem label="确认密码"><SpAInputPassword placeholder="仅预览" /></SpAFormItem>
        <SpAButton type="primary" block disabled>注册（预览已禁用）</SpAButton>
      </template>

      <template v-else-if="pageKind === 'consent'">
        <SpAFormItem label="授权应用"><SpAInput placeholder="仅预览" /></SpAFormItem>
        <SpAFormItem label="申请权限"><SpATextarea :model-value="'读取基础资料'" disabled :auto-size="{ minRows: 2 }" /></SpAFormItem>
        <SpAButton type="primary" block disabled>同意授权（预览已禁用）</SpAButton>
      </template>

      <template v-else-if="pageKind === 'mfa'">
        <SpAFormItem label="安全验证"><SpAInput placeholder="请输入动态码" /></SpAFormItem>
        <SpAButton type="primary" block disabled>安全验证（预览已禁用）</SpAButton>
      </template>

      <template v-else-if="pageKind === 'forgotPassword'">
        <SpAFormItem label="邮箱"><SpAInput placeholder="仅预览" /></SpAFormItem>
        <SpAFormItem label="验证码"><SpAInput placeholder="仅预览" /></SpAFormItem>
        <SpAFormItem label="新密码"><SpAInputPassword placeholder="仅预览" /></SpAFormItem>
        <SpAButton type="primary" block disabled>重置密码（预览已禁用）</SpAButton>
      </template>

      <template v-else>
        <SpAFormItem label="账号"><SpAInput placeholder="仅预览" /></SpAFormItem>
        <SpAFormItem label="密码"><SpAInputPassword placeholder="仅预览" /></SpAFormItem>
        <SpAButton type="primary" block disabled>登录（预览已禁用）</SpAButton>
      </template>
    </SpAForm>
  </section>
</template>

<script lang="ts" setup>
  import { computed } from 'vue';

  /** 只读预览页面类型：与路由 `appearance/preview/:page` 保持一致。 */
  export type AuthPagePreviewKind = 'login' | 'register' | 'consent' | 'mfa' | 'forgotPassword';

  const props = defineProps<{ page: AuthPagePreviewKind | string }>();

  const PAGE_LABELS: Record<string, string> = {
    login: '登录页',
    register: '注册页',
    consent: '授权确认页',
    mfa: '安全验证页',
    forgotPassword: '忘记密码页',
  };

  const pageKind = computed(() => String(props.page || 'login'));
  const pageLabel = computed(() => PAGE_LABELS[pageKind.value] || '登录页');
</script>

<style lang="less" scoped>
  .preview-card {
    width: min(100%, 452px);
    padding: 28px;
    background: #ffffff;
    border-radius: var(--oauth-card-radius);
  }

  .preview-title {
    margin: 0 0 16px;
    color: var(--sp-color-text-primary);
    font-size: 18px;
  }
</style>

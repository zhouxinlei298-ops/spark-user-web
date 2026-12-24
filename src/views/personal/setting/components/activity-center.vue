<template>
  <div class="activity-center">
    <SpATabs v-model:active-key="activeSection" type="line" size="small" :items="activityTabs" destroy-on-hidden>
      <template #contentRender="{ item }">
        <section class="activity-section">
          <LoginHistory v-if="item.key === 'login-logs'" />
          <template v-else-if="item.key === 'security-activity'">
            <SectionHeading
              :title="translate('userSetting.activity.securityActivity.title')"
              :description="translate('userSetting.activity.securityActivity.subtitle')"
            />
            <!-- 统一安全活动审计尚未上线：只提供导航与说明，不伪造任何历史数据。 -->
            <SpAEmpty :description="translate('userSetting.activity.securityActivity.placeholder')" />
          </template>
          <template v-else-if="item.key === 'sessions'">
            <SectionHeading
              :title="translate('userSetting.activity.sessions.title')"
              :description="translate('userSetting.activity.sessions.subtitle')"
            />
            <SessionManager />
          </template>
        </section>
      </template>
    </SpATabs>
  </div>
</template>

<script lang="ts" setup>
  import { computed, ref } from 'vue';
  import { translate } from '@/locale';
  import LoginHistory from './login-history.vue';
  import SectionHeading from './section-heading.vue';
  import SessionManager from './session-manager.vue';

  /**
   * 登录与活动：登录日志 / 安全活动 / 会话管理。
   *
   * <p>历史行为（登录日志、后续的安全活动）与当前会话状态（会话管理）同属一个大 Tab，
   * 但各自是独立的上下排列子 Tab，绝不混入同一个列表。激活状态保存在组件内部，
   * 不写入路由参数。</p>
   */
  const activeSection = ref('login-logs');
  const activityTabs = computed(() => [
    { key: 'login-logs', label: translate('userSetting.activity.section.loginLogs') },
    { key: 'security-activity', label: translate('userSetting.activity.section.securityActivity') },
    { key: 'sessions', label: translate('userSetting.activity.section.sessions') },
  ]);
</script>

<style scoped lang="less">
  // 二级 Tab 的标签栏在上、内容在下，内容区统一留出 20px 顶部间距。

  .activity-section + .activity-section {
    margin-top: 28px;
  }
</style>

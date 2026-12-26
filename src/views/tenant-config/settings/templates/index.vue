<template>
  <div class="template-config-page">
    <SpATabs v-model:active-key="activeSubject" type="line" :items="subjectTabs" destroy-on-hidden>
      <template #contentRender="{ item }">
        <SubjectFieldPanel :template-code="item.key" :subject-name="item.label" />
      </template>
    </SpATabs>
  </div>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import SubjectFieldPanel from '@/views/tenant-config/settings/templates/module/SubjectFieldPanel.vue';

  // 主体类型由服务端封闭枚举（AttributeSubjectType：user/role/organization/menu/station），
  // 新增主体类型必然伴随新属性处理器与前后端同步发版，此处展示名与后端枚举保持一致
  const SUBJECT_TYPE_NAMES: Array<{ key: string; label: string }> = [
    { key: 'user', label: '用户' },
    { key: 'role', label: '角色' },
    { key: 'organization', label: '组织' },
    { key: 'menu', label: '菜单' },
    { key: 'station', label: '岗位' },
  ];

  const activeSubject = ref(SUBJECT_TYPE_NAMES[0].key);
  const subjectTabs = SUBJECT_TYPE_NAMES;
</script>

<style scoped lang="less">
  // 列表页高度契约：页面根填满 Card body；页签头是固定区，页签内容区吃剩余高度。
  // SpATabs 是非 flex 约定的中间层，按它的实际 DOM 逐层透传：
  // .ant-tabs > .ant-tabs-body-holder > .ant-tabs-body > .ant-tabs-content，
  // 全部限定直接子代，不波及面板内可能出现的其它 Tabs。禁止 calc(100vh - ...) 视口公式。
  .template-config-page {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-width: 0;
    min-height: 0;

    // scoped 样式里同一条选择器只能有一个 :deep()（写多个时后面的会原样残留，整条规则失效），
    // 所以把整条直接子代链写进同一个 :deep()。
    > :deep(.ant-tabs),
    > :deep(.ant-tabs > .ant-tabs-body-holder),
    > :deep(.ant-tabs > .ant-tabs-body-holder > .ant-tabs-body),
    > :deep(.ant-tabs > .ant-tabs-body-holder > .ant-tabs-body > .ant-tabs-content) {
      display: flex;
      flex: 1 1 0;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
    }
  }
</style>

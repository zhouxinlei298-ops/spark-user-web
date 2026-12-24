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

<template>
  <SpACard variant="borderless" class="user-edit__section">
    <template #title>
      <div class="user-edit__section-title">
        <span>权限</span>
        <small>先选权限模型，再配置当前模型对应的组织、角色与岗位。</small>
      </div>
    </template>
    <SpAFormItem name="rbacModel" required :label-col="{ span: 0 }" :wrapper-col="{ span: 24 }">
      <SpOptionCardGroup
        :model-value="model.rbacModel"
        mode="radio"
        aria-label="权限模型"
        :options="modelOptions"
        @update:model-value="emit('modelChange', String($event ?? ''))"
      />
    </SpAFormItem>
    <SpAlert v-if="rbac0OnlyUserType" type="info" show-icon title="当前用户类型仅支持 RBAC0。" class="user-edit__alert" />
    <SpAlert
      v-else-if="model.rbacModel === RBAC_MODELS.RBAC1"
      type="warning"
      show-icon
      title="RBAC1 的服务端写入尚未实现。可查看已有配置，但请勿通过此页面变更权限模型。"
      class="user-edit__alert"
    />
    <SpAlert v-else type="info" show-icon title="切换权限模型会在保存时以新配置替换当前授权。" class="user-edit__alert" />

    <div class="user-edit__divider" />
    <div class="user-edit__subhead">
      <b>授权配置</b>
      <span>随当前模型就地切换</span>
    </div>
    <slot />
  </SpACard>
</template>

<script lang="ts" setup>
  import { computed } from 'vue';
  import { SpOptionCardGroup, type SpOptionCardOption } from '@sparkzxl/ui-components';
  import { RBAC0_ONLY_USER_TYPES, RBAC_MODELS } from '@/types/RBAC';
  import type { UserEditFormModel } from './user-edit-model';

  defineOptions({ name: 'UserRbacModelCard' });

  const props = defineProps<{ model: UserEditFormModel }>();
  const emit = defineEmits<{ modelChange: [value: string] }>();

  const rbac0OnlyUserType = computed(() => RBAC0_ONLY_USER_TYPES.has(props.model.userType));

  const isModelDisabled = (value: string) => {
    // RBAC1 服务端写入未开放：不可切入，已处于 RBAC1 的用户也不可切出，避免前端替换授权。
    if (value === RBAC_MODELS.RBAC1) return true;
    if (props.model.rbacModel === RBAC_MODELS.RBAC1) return true;
    if (rbac0OnlyUserType.value) return value !== RBAC_MODELS.RBAC0;
    return false;
  };

  const disabledReason = (value: string) => {
    if (value === RBAC_MODELS.RBAC1) return '服务端写入暂未开放，暂不可切换。';
    if (props.model.rbacModel === RBAC_MODELS.RBAC1) return '当前为 RBAC1，请勿通过此页面变更权限模型。';
    if (rbac0OnlyUserType.value) return '当前用户类型仅支持 RBAC0。';
    return undefined;
  };

  const modelOptions = computed<SpOptionCardOption[]>(() =>
    [
      { value: RBAC_MODELS.RBAC0, label: 'RBAC0 · 基本模型', description: '单组织或企业归属，直接授予角色与岗位。' },
      { value: RBAC_MODELS.RBAC1, label: 'RBAC1 · 角色分层', description: '组织归属与角色独立配置；服务端写入暂未开放。' },
      { value: RBAC_MODELS.RBAC2, label: 'RBAC2 · 角色限制', description: '按组织分别配置角色、岗位授权。' },
    ].map((option) => ({
      ...option,
      disabled: isModelDisabled(option.value),
      disabledReason: disabledReason(option.value),
    })),
  );
</script>

<style scoped lang="less">
  .user-edit__section {
    margin-top: 16px;
  }
  .user-edit__alert {
    margin-top: 12px;
  }
  .user-edit__section-title {
    display: grid;
    gap: 2px;
    small {
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
      font-weight: 400;
      line-height: 20px;
    }
  }
  .user-edit__divider {
    height: 1px;
    margin: 18px 0;
    background: var(--sp-color-border-default);
  }
  .user-edit__subhead {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 14px;
    b {
      font-size: 13px;
    }
    span {
      color: var(--sp-color-text-tertiary);
      font-size: 12px;
    }
  }
</style>

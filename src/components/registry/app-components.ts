/**
 * 应用自有组件表（不要求 Sp* 前缀，这些组件不属于组件库）。
 */
import type { Component } from 'vue';
import ExtendedAttributeForm from '../ExtendedAttributeForm/index.vue';
import OauthStage from '../oauth-stage/index.vue';
import OrganizationSelect from '../OrganizationSelect/index.vue';
import UserSelect from '../UserSelect/index.vue';

export const appComponents: Record<string, Component> = {
  ExtendedAttributeForm,
  UserSelect,
  OrganizationSelect,
  OauthStage,
};

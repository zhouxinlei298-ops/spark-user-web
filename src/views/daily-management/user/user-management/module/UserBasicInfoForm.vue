<template>
  <SpACard variant="borderless" class="user-edit__section">
    <template #title>
      <div class="user-edit__section-title">
        <span>基本信息</span>
        <small>账号、组织归属与联系方式；手机号当前为脱敏值。</small>
      </div>
    </template>
    <SpARow :gutter="16" justify="start">
      <SpACol :xs="24" :lg="8">
        <SpAFormItem v-bind="verticalItemCols" name="username" label="账号" :rules="formRules.username">
          <SpAInput v-model:value="model.username" placeholder="请输入账号" />
        </SpAFormItem>
      </SpACol>
      <SpACol :xs="24" :lg="8">
        <SpAFormItem v-bind="verticalItemCols" name="name" label="姓名" :rules="formRules.name">
          <SpAInput v-model:value="model.name" placeholder="请输入姓名" />
        </SpAFormItem>
      </SpACol>
      <SpACol :xs="24" :lg="8">
        <SpAFormItem v-bind="verticalItemCols" name="nickname" label="昵称">
          <SpAInput v-model:value="model.nickname" placeholder="请输入昵称" />
        </SpAFormItem>
      </SpACol>
      <SpACol v-if="model.id === null" :xs="24" :lg="8">
        <SpAFormItem v-bind="verticalItemCols" name="password" label="密码" :rules="formRules.password">
          <SpAInputPassword v-model:value="model.password" autocomplete="new-password" placeholder="请输入密码" />
          <PasswordStrengthMeter :password="model.password" :min-length="6" />
        </SpAFormItem>
      </SpACol>
      <SpACol :xs="24" :lg="8">
        <SpAFormItem v-bind="verticalItemCols" name="userType" label="用户类型" :rules="formRules.userType">
          <SpSelectDS
            :model-value="model.userType"
            :datasource="userTypeDataSource"
            placeholder="请选择用户类型"
            @update:model-value="emit('userTypeChange', String($event ?? ''))"
          />
        </SpAFormItem>
      </SpACol>
      <SpACol :xs="24" :lg="8">
        <SpAFormItem v-bind="verticalItemCols" name="gender" label="性别" :rules="formRules.gender">
          <SpSelectDS v-model="model.gender" :datasource="genderDataSource" placeholder="请选择性别" />
        </SpAFormItem>
      </SpACol>
      <SpACol :xs="24" :lg="8">
        <SpAFormItem v-bind="verticalItemCols" name="phoneNumber" label="手机号" :rules="phoneNumberRules">
          <SpAInput v-model:value="model.phoneNumber" placeholder="请输入手机号" />
          <p v-if="isMaskedPhone" class="masked-contact-hint"> 当前为脱敏值：输入新号码即更换，清空后保存将删除手机号</p>
        </SpAFormItem>
      </SpACol>
      <SpACol :xs="24" :lg="8">
        <SpAFormItem v-bind="verticalItemCols" name="email" label="邮箱" :rules="formRules.email">
          <SpEmail v-model="model.email" />
        </SpAFormItem>
      </SpACol>
      <SpACol :xs="24" :lg="8">
        <SpAFormItem v-bind="verticalItemCols" name="birthdate" label="生日">
          <SpADatePicker v-model:value="model.birthdate" style="width: 100%" format="YYYY-MM-DD" value-format="YYYY-MM-DD" />
        </SpAFormItem>
      </SpACol>
      <SpACol :xs="24" :lg="8">
        <SpAFormItem v-bind="verticalItemCols" name="avatar" label="头像">
          <SpFileUpload v-model="model.avatar" :value-format="'array'" replace list-type="picture" accept=".png,.jpg,.jpeg" :limit="1" />
        </SpAFormItem>
      </SpACol>
      <SpACol :xs="24" :lg="8">
        <SpAFormItem v-bind="verticalItemCols" name="positionStatus" label="在职状态" :rules="formRules.positionStatus">
          <SpSelectDS v-model="model.positionStatus" :datasource="positionStatusDataSource" placeholder="请选择在职状态" />
        </SpAFormItem>
      </SpACol>
      <SpACol :xs="24" :lg="8">
        <SpAFormItem v-bind="verticalItemCols" name="status" label="状态" required>
          <SpASwitch v-model:checked="model.status" />
        </SpAFormItem>
      </SpACol>
    </SpARow>
  </SpACard>
</template>

<script lang="ts" setup>
  import type { Rule as FieldRule } from 'antdv-next';
  import type { FieldDatasource } from '@sparkzxl/shared-types';
  import { computed } from 'vue';
  import { dataSourceManager } from '@sparkzxl/ui-components';
  import PasswordStrengthMeter from '@/components/PasswordStrengthMeter/index.vue';
  import { SpFileUpload } from '@/components/registry/sp-components';
  import { isMaskedValue } from '@/utils/util';
  import type { UserEditFormModel } from './user-edit-model';

  defineOptions({ name: 'UserBasicInfoForm' });

  const model = defineModel<UserEditFormModel>({ required: true });

  const props = defineProps<{
    /** 用户类型字典数据源（由容器加载后传入，加载失败时为 undefined） */
    userTypeDataSource?: FieldDatasource;
    positionStatusDataSource?: FieldDatasource;
    /** 编辑态：详情只回掩码/空手机号，改为非必填并放行掩码回传值 */
    editing?: boolean;
  }>();

  const emit = defineEmits<{ userTypeChange: [value: string] }>();

  // 垂直标签：宽抽屉多列布局下右侧对齐的水平标签会挤占输入框宽度，改为标签在上、控件通栏。
  const verticalItemCols = { labelCol: { span: 24 }, wrapperCol: { span: 24 } };

  const PHONE_PATTERN = /^1[3-9]\d{9}$/;
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // 编辑态手机号非必填：空值=不动或随清空指令删除；掩码回传值不参与格式校验，仅拦截新输入的非法明文。
  const validateOptionalPhoneNumber = async (_rule: FieldRule, value: string) => {
    if (!value || isMaskedValue(value)) return;
    if (!PHONE_PATTERN.test(value)) throw new Error('手机号格式不正确');
  };

  const phoneNumberRules = computed<FieldRule[]>(() =>
    props.editing
      ? [{ validator: validateOptionalPhoneNumber, trigger: 'blur' }]
      : [
          { required: true, message: '请输入手机号' },
          { pattern: PHONE_PATTERN, message: '手机号格式不正确' },
        ],
  );

  const isMaskedPhone = computed(() => isMaskedValue(model.value.phoneNumber));

  // 与个人中心「修改密码」保持一致的强度约束：至少 6 位且同时包含字母与数字。
  const validatePassword = async (_rule: FieldRule, value: string) => {
    if (!value) return;
    if (value.length < 6 || !/[a-zA-Z]/.test(value) || !/\d/.test(value)) {
      throw new Error('密码至少 6 位，且需同时包含字母和数字');
    }
  };

  // 账号格式规则由后端契约兜底，前端只拦截必填与纯空白输入，避免自创格式误伤存量账号。
  const formRules: Record<string, FieldRule[]> = {
    username: [{ required: true, message: '请输入账号', whitespace: true }],
    name: [{ required: true, message: '请输入姓名', whitespace: true }],
    password: [
      { required: true, message: '请输入密码' },
      { validator: validatePassword, trigger: 'blur' },
    ],
    userType: [{ required: true, message: '请选择用户类型' }],
    gender: [{ required: true, message: '请选择性别' }],
    // 非必填规则：空值跳过校验，仅在用户填写了邮箱时检查格式。
    email: [{ pattern: EMAIL_PATTERN, message: '邮箱格式不正确' }],
    positionStatus: [{ required: true, message: '请选择在职状态' }],
  };

  const genderDataSource = dataSourceManager.createStaticSource([
    { key: 'man', label: '男', value: '男' },
    { key: 'woman', label: '女', value: '女' },
    { key: 'unknown', label: '未知', value: '未知' },
  ]);
</script>

<style scoped lang="less">
  // 掩码回显提示：说明「改=换号、清空=删号」语义，避免把脱敏值当作真实数据。
  .masked-contact-hint {
    margin-top: 4px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--sp-color-text-tertiary);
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
</style>

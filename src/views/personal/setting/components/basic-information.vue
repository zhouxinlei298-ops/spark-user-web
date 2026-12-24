<template>
  <section class="basic-panel">
    <SectionHeading :title="translate('userSetting.title.basicInfo')" :description="translate('userSetting.basicInfo.subtitle')">
      <template #actions>
        <SpAButton type="primary" size="small" :loading="saving" @click="validate">
          {{ translate('userSetting.save') }}
        </SpAButton>
      </template>
    </SectionHeading>

    <SpAForm ref="formRef" :model="formData" class="form" :label-col="{ span: 7 }" :wrapper-col="{ span: 17 }">
      <div class="profile-grid">
        <SpFileUpload
          v-model="formData.avatar"
          :action="avatarUploadAction"
          :response-adapter="normalizeAttachmentUploadResponse"
          accept="image/png,image/jpeg,image/jpg,image/webp"
          :show-upload-list="false"
          :limit="1"
          replace
          :confirm-before-upload="false"
          :before-upload="beforeAvatarUpload"
          :get-headers="fileUploadHeaders"
          :notify="false"
          @event="handleAvatarUploadEvent"
        >
          <template #trigger>
            <SpASpace :size="12">
              <SpASpin :spinning="uploadLoading" size="small">
                <SpAAvatar :size="64" class="profile-avatar">
                  <img v-if="avatarPreviewUrl" :src="avatarPreviewUrl" alt="avatar" />
                </SpAAvatar>
              </SpASpin>
              <SpAButton size="small" :disabled="uploadLoading">
                {{ translate('userSetting.basicInfo.avatar.change') }}
              </SpAButton>
            </SpASpace>
          </template>
        </SpFileUpload>
      </div>

      <div class="form-grid">
        <SpAFormItem
          name="name"
          :label="translate('userSetting.basicInfo.form.label.name')"
          :rules="[{ required: true, message: translate('userSetting.form.error.name.required') }]"
        >
          <SpAInput v-model:value="formData.name" :max-length="64" :placeholder="translate('userSetting.basicInfo.placeholder.name')" />
        </SpAFormItem>
        <SpAFormItem
          name="nickname"
          :label="translate('userSetting.basicInfo.form.label.nickname')"
          :rules="[{ required: true, message: translate('userSetting.form.error.nickname.required') }]"
        >
          <SpAInput
            v-model:value="formData.nickname"
            :max-length="64"
            :placeholder="translate('userSetting.basicInfo.placeholder.nickname')"
          />
        </SpAFormItem>
        <SpAFormItem
          name="gender"
          :label="translate('userSetting.basicInfo.form.label.gender')"
          :rules="[{ required: true, message: translate('userSetting.form.error.gender.required') }]"
        >
          <SpASelect
            v-model:value="formData.gender"
            :placeholder="translate('userSetting.basicInfo.placeholder.gender')"
            :options="genderOptions"
          />
        </SpAFormItem>
        <SpAFormItem name="birthdate" :label="translate('userSetting.basicInfo.form.label.birthdate')">
          <SpADatePicker
            v-model:value="formData.birthdate"
            class="birthdate-picker"
            value-format="YYYY-MM-DD"
            :disabled-date="disableFutureDate"
            :placeholder="translate('userSetting.basicInfo.placeholder.birthdate')"
          />
        </SpAFormItem>
        <SpAFormItem name="address" :label="translate('userSetting.basicInfo.form.label.address')">
          <SpAInput
            v-model:value="formData.address"
            :max-length="1024"
            :placeholder="translate('userSetting.basicInfo.placeholder.address')"
          />
        </SpAFormItem>
      </div>

      <div class="contact-summary">
        <div class="contact-item">
          <span class="contact-label">{{ translate('userSetting.label.phone') }}</span>
          <span class="contact-value">{{ phoneNumber || '-' }}</span>
          <SpATag :color="phoneVerified ? 'success' : 'orange'">
            {{ translate(phoneVerified ? 'userSetting.basicInfo.contact.verified' : 'userSetting.basicInfo.contact.unverified') }}
          </SpATag>
        </div>
        <div class="contact-item">
          <span class="contact-label">{{ translate('userSetting.basicInfo.form.label.email') }}</span>
          <span class="contact-value">{{ emailValue || '-' }}</span>
          <SpATag :color="emailVerified ? 'success' : 'orange'">
            {{ translate(emailVerified ? 'userSetting.basicInfo.contact.verified' : 'userSetting.basicInfo.contact.unverified') }}
          </SpATag>
        </div>
        <p class="contact-tip">{{ translate('userSetting.basicInfo.contact.tip') }}</p>
      </div>
    </SpAForm>
  </section>
</template>

<script lang="ts" setup>
  import { computed, reactive, ref, watch, PropType } from 'vue';
  import type { FormInstance } from 'antdv-next';
  import { message as Message } from 'antdv-next';
  import type { Dayjs } from 'dayjs';
  import { SpFileUpload } from '@/components/registry/sp-components';
  import type { UploadFileModel } from '@sparkzxl/shared-types';
  import { translate } from '@/locale';
  import { useEventHandle, type UploadEventMap } from '@sparkzxl/ui-components';
  import { bffSelfServiceAction, fileUploadHeaders } from '@/utils/file-upload';
  import { getAttachmentReferenceId, toDirectAttachmentUrl } from '@/utils/attachment';
  import { getAttachmentAccess } from '@/api/attachment';
  import { normalizeAttachmentUploadResponse } from '@/utils/attachment-upload';
  import { useUserStore } from '@/store';
  import { UserInfo } from '@/store/modules/user/types';
  import { updateMyBasicInfo, type MyProfileUpdate } from '@/api/user';
  import { desensitizationEmail, desensitizationMobile } from '@/utils/util';
  import SectionHeading from './section-heading.vue';

  const props = defineProps({
    data: {
      type: Object as PropType<UserInfo>,
      default() {
        return {};
      },
    },
  });

  const avatarUploadAction = bffSelfServiceAction('/avatar/upload');
  const userStore = useUserStore();
  const formRef = ref<FormInstance>();
  const saving = ref(false);
  const uploadLoading = ref(false);

  const genderOptions = computed(() => [
    { label: translate('userSetting.basicInfo.gender.male'), value: '男' },
    { label: translate('userSetting.basicInfo.gender.female'), value: '女' },
    { label: translate('userSetting.basicInfo.gender.unknown'), value: '未知' },
  ]);

  const toAvatarModels = (value: NonNullable<MyProfileUpdate['avatar']> | string | undefined): MyProfileUpdate['avatar'] => {
    if (Array.isArray(value)) return value;
    const id = getAttachmentReferenceId(value);
    return id
      ? [{ fileId: id, attachmentReference: `attachment:${id}`, originalFileName: 'avatar', fileUrl: `attachment:${id}` }]
      : undefined;
  };

  const buildFormData = (): MyProfileUpdate => ({
    name: props.data.name ?? '',
    nickname: props.data.nickname ?? '',
    gender: props.data.gender ?? '',
    birthdate: props.data.birthdate ?? undefined,
    address: props.data.address ?? undefined,
    avatar: toAvatarModels(props.data.avatar),
  });

  const formData = reactive<MyProfileUpdate>(buildFormData());

  /** 原生 img 的展示地址：上传响应自带短期地址；初始稳定引用换发一次。 */
  const avatarPreviewUrl = ref('');

  watch(
    () => props.data.avatar,
    async (reference) => {
      // 服务端新契约：结构化模型数组，fileUrl 已是刷新过的短期地址，直接原生渲染
      if (Array.isArray(reference)) {
        avatarPreviewUrl.value = toDirectAttachmentUrl(reference[0]?.fileUrl || reference[0]?.previewUrl);
        return;
      }
      const direct = toDirectAttachmentUrl(reference);
      if (direct) {
        avatarPreviewUrl.value = direct;
        return;
      }
      const id = getAttachmentReferenceId(reference);
      if (!id) {
        avatarPreviewUrl.value = '';
        return;
      }
      try {
        const access = await getAttachmentAccess(id);
        avatarPreviewUrl.value = access?.url || '';
      } catch {
        avatarPreviewUrl.value = '';
      }
    },
    { immediate: true },
  );

  const phoneNumber = computed(() => (props.data.phoneNumber ? desensitizationMobile(props.data.phoneNumber) : ''));
  const emailValue = computed(() => (props.data.email ? desensitizationEmail(props.data.email) : ''));
  const phoneVerified = computed(() => props.data.phoneNumberVerified === true);
  const emailVerified = computed(() => props.data.emailVerified === true);

  const disableFutureDate = (current?: Dayjs) => Boolean(current && current.valueOf() > Date.now());

  const beforeAvatarUpload = (file: File): boolean => {
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      Message.error(translate('userSetting.basicInfo.avatar.typeError'));
      return false;
    }
    if (file.size > 2 * 1024 * 1024) {
      Message.error(translate('userSetting.basicInfo.avatar.sizeError'));
      return false;
    }
    return true;
  };

  const setAvatarFromUpload = (models: UploadFileModel[]) => {
    const uploaded = models[0];
    // 新版组件库会输出 attachmentReference；当前已安装 2.0.0 尚未包含该类型，先做兼容扩展。
    const attachmentReference = (uploaded as UploadFileModel & { attachmentReference?: string })?.attachmentReference;
    const attachmentId =
      getAttachmentReferenceId(attachmentReference) || getAttachmentReferenceId(uploaded?.fileUrl) || String(uploaded?.fileId || '');
    if (/^[1-9][0-9]{0,19}$/.test(attachmentId)) {
      formData.avatar = [
        {
          fileId: attachmentId,
          attachmentReference: `attachment:${attachmentId}`,
          originalFileName: 'avatar',
          fileUrl: `attachment:${attachmentId}`,
        },
      ];
    }
    // 上传响应即带短期签名地址，直接原生渲染，不再经组件解析。
    avatarPreviewUrl.value = toDirectAttachmentUrl(uploaded?.fileUrl || uploaded?.previewUrl);
  };
  const handleAvatarLoading = (loading: boolean) => {
    uploadLoading.value = loading;
  };
  const handleAvatarSuccess = () => {
    Message.success(translate('userSetting.basicInfo.avatar.success'));
  };
  const handleAvatarError = (error: unknown) => {
    const message = typeof error === 'object' && error && 'message' in error ? String((error as { message?: unknown }).message) : '';
    Message.error(message || translate('userSetting.basicInfo.avatar.failed'));
  };
  const handleAvatarUploadEvent = useEventHandle<UploadEventMap>({
    'upload:start': () => handleAvatarLoading(true),
    'upload:success': (payload) => {
      setAvatarFromUpload(payload.models);
      handleAvatarLoading(false);
      handleAvatarSuccess();
    },
    'upload:error': (payload) => {
      handleAvatarLoading(false);
      handleAvatarError(payload.message);
    },
  });

  const validate = async () => {
    // AntDV 的 form.validate() 校验通过时 resolve 表单值（Arco 时代为 undefined），
    // 必须用 try/catch 判断校验失败，不能以返回值真假作判断。
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    saving.value = true;
    try {
      const result = await updateMyBasicInfo(formData);
      if (result) {
        userStore.setInfo({
          name: formData.name,
          nickname: formData.nickname,
          gender: formData.gender,
          birthdate: formData.birthdate,
          address: formData.address,
          avatar: formData.avatar,
        });
        Message.success(translate('userSetting.basicInfo.saveSuccess'));
      } else {
        Message.error(translate('userSetting.basicInfo.saveFailed'));
      }
    } catch {
      Message.error(translate('userSetting.basicInfo.saveFailed'));
    } finally {
      saving.value = false;
    }
  };
</script>

<style scoped lang="less">
  .basic-panel {
    width: 100%;
    padding-bottom: 8px;
  }

  .form {
    width: 100%;
  }

  .profile-grid {
    margin-bottom: 16px;
    line-height: 64px;
  }

  .profile-avatar {
    flex: 0 0 auto;
    border: 2px solid var(--sp-color-border-default);
    background-color: var(--sp-color-fill-selected);
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 28px;
  }

  .birthdate-picker {
    width: 100%;
  }

  .contact-summary {
    padding: 16px;
    margin-bottom: 18px;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 6px;
    background-color: var(--sp-color-fill-subtle);
  }

  .contact-item {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 30px;
    color: var(--sp-color-text-secondary);
    font-size: 13px;
  }

  .contact-label {
    flex: 0 0 72px;
    color: var(--sp-color-text-tertiary);
  }

  .contact-value {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .contact-tip {
    margin: 8px 0 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    line-height: 18px;
  }

  @media (max-width: 720px) {
    .form-grid {
      grid-template-columns: 1fr;
    }
  }
</style>

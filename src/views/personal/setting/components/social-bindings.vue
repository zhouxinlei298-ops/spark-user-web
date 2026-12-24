<template>
  <section>
    <SectionHeading compact :title="translate('userSetting.security.social.title')">
      <template #actions>
        <SpATooltip :title="translate('userSetting.security.social.refresh')">
          <SpAButton size="small" :loading="Boolean(loading)" @click="loadBindings">
            <template #icon>
              <SpIcon name="icon-refresh" />
            </template>
          </SpAButton>
        </SpATooltip>
      </template>
    </SectionHeading>

    <template v-if="bindings.length">
      <SettingRow
        v-for="binding in bindings"
        :key="binding.id"
        nested
        :title="binding.displayName || binding.providerCode"
        :description="bindingDescription(binding)"
        :status="{ text: translate('userSetting.security.status.bound'), color: 'success' }"
      >
        <template #icon>
          <SpAAvatar :size="26" class="binding-avatar">
            <img v-if="binding.avatar" :src="binding.avatar" :alt="binding.displayName || binding.providerCode" />
            <span v-else>{{ providerInitial(binding) }}</span>
          </SpAAvatar>
        </template>
        <template #actions>
          <SpAPopconfirm
            :title="translate('userSetting.security.social.unbindConfirm')"
            :ok-button-props="DANGER_OK_BUTTON_PROPS"
            @confirm="unbind(binding)"
          >
            <SpAButton type="text" danger size="small" :loading="unbindingId === binding.id">
              {{ translate('userSetting.SecuritySettings.button.unbind') }}
            </SpAButton>
          </SpAPopconfirm>
        </template>
      </SettingRow>
    </template>
    <SpAEmpty v-else-if="!loading" :description="translate('userSetting.security.social.empty')" />
  </section>
</template>

<script setup lang="ts">
  import { onMounted, ref } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';

  import { message as Message } from 'antdv-next';
  import { translate } from '@/locale';
  import { listMySocialBindings, unbindMySocialBinding, type SocialUserBinding } from '@/api/my-social-bindings';
  import SectionHeading from './section-heading.vue';
  import SettingRow from './setting-row.vue';

  const bindings = ref<SocialUserBinding[]>([]);
  const loading = ref(false);
  const unbindingId = ref<number>();

  const loadBindings = async () => {
    loading.value = true;
    try {
      bindings.value = await listMySocialBindings();
    } finally {
      loading.value = false;
    }
  };

  const providerInitial = (binding: SocialUserBinding) => (binding.providerCode || '?').charAt(0).toUpperCase();

  const bindingDescription = (binding: SocialUserBinding) =>
    [binding.providerCode, binding.providerSubjectMasked, binding.boundAt ? new Date(binding.boundAt).toLocaleString() : '']
      .filter(Boolean)
      .join(' · ');

  const unbind = async (binding: SocialUserBinding) => {
    unbindingId.value = binding.id;
    try {
      await unbindMySocialBinding(binding.id);
      Message.success(translate('userSetting.security.social.unbindSuccess'));
      await loadBindings();
    } catch {
      Message.error(translate('userSetting.security.social.unbindFailed'));
    } finally {
      unbindingId.value = undefined;
    }
  };

  onMounted(loadBindings);
</script>

<style scoped lang="less">
  .binding-avatar {
    flex: none;
    color: var(--sp-color-text-secondary);
    background-color: var(--sp-color-fill-selected);
  }
</style>

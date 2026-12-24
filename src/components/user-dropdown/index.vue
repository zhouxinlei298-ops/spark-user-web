<template>
  <SpUserDropdown
    :avatar="avatarUrl"
    :display-name="displayName"
    :username="userStore.username"
    @settings="goSettings"
    @logout="handleLogout"
  />
</template>

<script lang="ts" setup>
  import { computed } from 'vue';
  import { useRouter } from 'vue-router';
  import { SpUserDropdown } from '@sparkzxl/ui-components';
  import useUser from '@/hooks/user';
  import { useUserStore } from '@/store';
  import { useAttachmentAccess } from '@/composables/use-attachment-access';
  import { toAttachmentReference } from '@/utils/attachment';
  import { translate } from '@/locale';

  defineOptions({ name: 'UserDropdown' });

  const router = useRouter();
  const userStore = useUserStore();
  const { logout } = useUser();

  const displayName = computed(() => userStore.nickname || userStore.name || userStore.username || translate('userCard.unnamed'));
  const { url: resolvedAvatarUrl } = useAttachmentAccess(() => toAttachmentReference(userStore.avatar));
  const avatarUrl = computed(() => resolvedAvatarUrl.value);

  const goSettings = () => {
    router.push({ name: 'setting' });
  };
  const handleLogout = async () => {
    await logout();
  };
</script>

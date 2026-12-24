<template>
  <div v-if="!appStore.navbar" class="fixed-settings" @click="setVisible">
    <SpAButton type="primary">
      <template #icon>
        <SpIcon name="icon-settings" />
      </template>
    </SpAButton>
  </div>
  <SpADrawer :size="300" destroy-on-hidden :open="open" @close="cancel">
    <template #title>{{ translate('settings.title') }}</template>
    <Block :options="contentOpts" :title="translate('settings.content')" />
    <Block :options="othersOpts" :title="translate('settings.otherSettings')" />
    <SpAlert type="info" show-icon :title="translate('settings.alertContent')" />
    <template #footer>
      <div class="global-setting__footer">
        <SpAButton @click="cancel">{{ translate('settings.close') }}</SpAButton>
        <SpAButton type="primary" @click="copySettings">{{ translate('settings.copySettings') }}</SpAButton>
      </div>
    </template>
  </SpADrawer>
</template>

<script lang="ts" setup>
  import { useAppStore } from '@/store';
  import { message as Message } from 'antdv-next';
  import { useClipboard } from '@vueuse/core';
  import { translate } from '@/locale';
  import Block from './block.vue';

  const emit = defineEmits(['cancel']);

  const appStore = useAppStore();
  const { copy } = useClipboard();
  const open = computed(() => appStore.globalSettings);
  const contentOpts: any = computed(() => [
    {
      name: 'settings.themeMode',
      key: 'themeMode',
      type: 'select',
      defaultVal: appStore.themeMode,
      options: [
        { label: translate('settings.themeMode.light'), value: 'light' },
        { label: translate('settings.themeMode.dark'), value: 'dark' },
      ],
    },
    { name: 'settings.navbar', key: 'navbar', defaultVal: appStore.navbar },
    {
      name: 'settings.menu',
      key: 'menu',
      defaultVal: appStore.menu,
    },
    {
      name: 'settings.topMenu',
      key: 'topMenu',
      defaultVal: appStore.topMenu,
    },
    { name: 'settings.footer', key: 'footer', defaultVal: appStore.footer },
    { name: 'settings.tabBar', key: 'tabBar', defaultVal: appStore.tabBar },
    {
      name: 'settings.menuFromServer',
      key: 'menuFromServer',
      defaultVal: appStore.menuFromServer,
    },
    {
      name: 'settings.menuWidth',
      key: 'menuWidth',
      defaultVal: appStore.menuWidth,
      type: 'number',
    },
  ]);
  const othersOpts: any = computed(() => [
    {
      name: 'settings.colorWeak',
      key: 'colorWeak',
      defaultVal: appStore.colorWeak,
    },
  ]);

  const cancel = () => {
    appStore.updateSettings({ globalSettings: false });
    emit('cancel');
  };
  const copySettings = async () => {
    const text = JSON.stringify(appStore.$state, null, 2);
    await copy(text);
    Message.success(translate('settings.copySettings.message'));
  };
  const setVisible = () => {
    appStore.updateSettings({ globalSettings: true });
  };
</script>

<style scoped lang="less">
  .fixed-settings {
    position: fixed;
    top: 280px;
    right: 0;

    svg {
      font-size: 18px;
      vertical-align: -4px;
    }
  }

  .global-setting__footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
</style>

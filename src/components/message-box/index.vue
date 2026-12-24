<template>
  <SpASpin style="display: block" :spinning="Boolean(loading)">
    <SpATabs :active-key="messageType" :items="messageBoxTabs" destroy-on-hidden>
      <template #contentRender>
        <SpAResult v-if="!renderList.length" status="404">
          <template #subTitle>{{ translate('messageBox.noContent') }}</template>
        </SpAResult>
        <List :render-list="renderList" :unread-count="unreadCount" @item-click="handleItemClick" />
      </template>
      <template #rightExtra>
        <SpAButton type="text" @click="emptyList">
          {{ translate('messageBox.tab.button') }}
        </SpAButton>
      </template>
    </SpATabs>
  </SpASpin>
</template>

<script lang="ts" setup>
  import { MessageListType, MessageRecord, queryMessageList, setMessageStatus } from '@/api/message';
  import { useLoading } from '@sparkzxl/ui-components';
  import { translate } from '@/locale';
  import List from './list.vue';

  interface TabItem {
    key: string;
    title: string;
    avatar?: string;
  }
  const { loading, setLoading } = useLoading(true);
  const messageType = ref('message');
  const messageData = reactive<{
    renderList: MessageRecord[];
    messageList: MessageRecord[];
  }>({
    renderList: [],
    messageList: [],
  });
  const tabList: TabItem[] = [
    {
      key: 'message',
      title: translate('messageBox.tab.title.message'),
    },
    {
      key: 'notice',
      title: translate('messageBox.tab.title.notice'),
    },
    {
      key: 'todo',
      title: translate('messageBox.tab.title.todo'),
    },
  ];
  const getUnreadList = (type: string) => {
    const list = messageData.messageList.filter((item) => item.type === type && !item.status);
    return list;
  };
  const formatUnreadLength = (type: string) => {
    const list = getUnreadList(type);
    return list.length ? `(${list.length})` : ``;
  };
  const messageBoxTabs = computed(() => tabList.map((item) => ({ key: item.key, label: `${item.title}${formatUnreadLength(item.key)}` })));
  async function fetchSourceData() {
    setLoading(true);
    try {
      const { data } = await queryMessageList();
      messageData.messageList = data;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (err) {
      // you can report use errorHandler or other
    } finally {
      setLoading(false);
    }
  }
  async function readMessage(data: MessageListType) {
    const ids = data.map((item) => item.id);
    await setMessageStatus({ ids });
    await fetchSourceData();
  }
  const renderList = computed(() => {
    return messageData.messageList.filter((item) => messageType.value === item.type);
  });
  const unreadCount = computed(() => {
    return renderList.value.filter((item) => !item.status).length;
  });
  const handleItemClick = (items: MessageListType) => {
    if (renderList.value.length) readMessage([...items]);
  };
  const emptyList = () => {
    messageData.messageList = [];
  };
  fetchSourceData();
</script>

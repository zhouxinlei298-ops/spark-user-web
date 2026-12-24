<template>
  <SpACard
    class="general-card"
    :title="translate('userSetting.certification.title.enterprise')"
    :styles="{ header: { padding: '0px 20px 16px 20px' } }"
  >
    <template #extra>
      <SpATypographyLink>{{ translate('userSetting.certification.extra.enterprise') }}</SpATypographyLink>
    </template>
    <SpADescriptions
      class="card-content"
      :column="3"
      layout="horizontal"
      :styles="{
        label: { fontWeight: 'normal' },
        content: {
          width: '200px',
          paddingLeft: '8px',
          textAlign: 'left',
        },
      }"
    >
      <SpADescriptionsItem v-for="item in renderData" :key="item.label" :label="translate(item.label)">
        <SpATag v-if="item.label === 'userSetting.certification.label.status'" color="success">已认证</SpATag>
        <span v-else>{{ item.value }}</span>
      </SpADescriptionsItem>
    </SpADescriptions>
  </SpACard>
</template>

<script lang="ts" setup>
  import { EnterpriseCertificationModel } from '@/api/user-center';
  import { translate } from '@/locale';
  import { computed } from 'vue';

  const props = defineProps<{
    enterpriseInfo: EnterpriseCertificationModel;
  }>();

  const renderData = computed(() => {
    const {
      accountType,
      status,
      time,
      legalPerson,
      certificateType,
      authenticationNumber,
      enterpriseName,
      enterpriseCertificateType,
      organizationCode,
    } = props.enterpriseInfo;
    return [
      {
        label: 'userSetting.certification.label.accountType',
        value: String(accountType),
      },
      {
        label: 'userSetting.certification.label.status',
        value: String(status),
      },
      {
        label: 'userSetting.certification.label.time',
        value: time,
      },
      {
        label: 'userSetting.certification.label.legalPerson',
        value: legalPerson,
      },
      {
        label: 'userSetting.certification.label.certificateType',
        value: certificateType,
      },
      {
        label: 'userSetting.certification.label.authenticationNumber',
        value: authenticationNumber,
      },
      {
        label: 'userSetting.certification.label.enterpriseName',
        value: enterpriseName,
      },
      {
        label: 'userSetting.certification.label.enterpriseCertificateType',
        value: enterpriseCertificateType,
      },
      {
        label: 'userSetting.certification.label.organizationCode',
        value: organizationCode,
      },
    ];
  });
</script>

<style scoped lang="less">
  .card-content {
    width: 100%;
    padding: 20px;
    background-color: var(--sp-color-fill-subtle);
  }

  .item-label {
    min-width: 98px;
    text-align: right;
    color: var(--sp-color-text-secondary);

    &:after {
      content: ':';
    }
  }
</style>

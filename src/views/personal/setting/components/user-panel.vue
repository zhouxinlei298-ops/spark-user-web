<template>
  <SpACard variant="borderless" class="profile-card">
    <!-- 渐变横幅：纯装饰，不承载信息 -->
    <div class="profile-banner" aria-hidden="true">
      <span class="banner-orb banner-orb--1" />
      <span class="banner-orb banner-orb--2" />
    </div>

    <div class="profile-body">
      <!-- 头部：头像 + 姓名/账号 + 类型标签 + 快捷信息 -->
      <div class="profile-hero">
        <SpAAvatar :size="84" class="info-avatar">
          <img v-if="avatarUrl" :src="avatarUrl" alt="avatar" />
        </SpAAvatar>

        <div class="profile-meta">
          <div class="profile-name-row">
            <span class="profile-name">{{ displayName }}</span>
            <SpATag v-if="props.data.userTypeName" color="blue" class="type-tag">
              {{ props.data.userTypeName }}
            </SpATag>
          </div>
          <div class="profile-username">
            <SpIcon name="icon-user" class="meta-icon" />
            <span>{{ props.data.username || '-' }}</span>
          </div>

          <div class="profile-chips">
            <span v-if="personalTenantLabel" class="chip">
              <SpIcon name="icon-home" class="meta-icon" />
              {{ personalTenantLabel }}
            </span>
            <span v-if="props.data.createdAt" class="chip">
              <SpIcon name="icon-calendar" class="meta-icon" />
              {{ props.data.createdAt }}
            </span>
          </div>
        </div>
      </div>

      <div class="profile-divider" />

      <!-- 信息网格：有值才显示对应卡片 -->
      <dl class="info-grid">
        <div v-for="item in infoItems" :key="item.key" class="info-cell">
          <dt class="info-label">
            <SpIcon :name="item.icon" class="info-icon" />
            <span>{{ translate(item.label) }}</span>
          </dt>
          <dd class="info-value">
            <span>{{ item.value || '-' }}</span>
            <SpIcon v-if="item.verified" name="icon-check-circle-fill" class="verified-badge" />
          </dd>
        </div>
      </dl>
    </div>
  </SpACard>
</template>

<script lang="ts" setup>
  import { computed, PropType } from 'vue';

  import { UserInfo } from '@/store/modules/user/types';
  import { translate } from '@/locale';
  import { desensitizationEmail, desensitizationMobile } from '@/utils/util';
  import { useAttachmentAccess } from '@/composables/use-attachment-access';
  import { toAttachmentReference } from '@/utils/attachment';

  const props = defineProps({
    data: {
      type: Object as PropType<UserInfo>,
      default() {
        return {};
      },
    },
  });

  const DEFAULT_AVATAR = 'https://i.gtimg.cn/club/item/face/img/2/15922_100.gif';
  const { url: resolvedAvatarUrl } = useAttachmentAccess(() => toAttachmentReference(props.data.avatar));
  const avatarUrl = computed(() => resolvedAvatarUrl.value || DEFAULT_AVATAR);
  // 工作租户名称只能在与登录租户一致时复用；切换后展示登录租户 ID。
  const personalTenantLabel = computed(() => {
    const tenantId = props.data.personalTenantId;
    return tenantId && tenantId === props.data.tenantId ? props.data.tenantName || tenantId : tenantId;
  });
  const displayName = computed(() => props.data.name || props.data.nickname || props.data.username || '-');

  interface InfoItem {
    key: string;
    label: string;
    value?: string | number;
    icon: string;
    verified?: boolean;
  }

  const infoItems = computed<InfoItem[]>(() => {
    const items: InfoItem[] = [
      {
        key: 'userCode',
        label: 'userSetting.label.userCode',
        value: props.data.userCode,
        icon: 'IdcardOutlined',
      },
      {
        key: 'nickname',
        label: 'userSetting.label.nickname',
        value: props.data.nickname,
        icon: 'UserOutlined',
      },
      {
        key: 'phone',
        label: 'userSetting.label.phone',
        // /bff/session 下发的是脱敏值；对明文同样脱敏，避免后端补齐个人资料后直接展示完整手机号/邮箱
        value: props.data.phoneNumber ? desensitizationMobile(props.data.phoneNumber) : undefined,
        icon: 'MobileOutlined',
        verified: props.data.phoneNumberVerified,
      },
      {
        key: 'email',
        label: 'userSetting.label.email',
        value: props.data.email ? desensitizationEmail(props.data.email) : undefined,
        icon: 'MailOutlined',
        verified: props.data.emailVerified,
      },
      {
        key: 'tenant',
        label: 'userSetting.label.personalTenant',
        value: personalTenantLabel.value,
        icon: 'HomeOutlined',
      },
      {
        key: 'createdAt',
        label: 'userSetting.label.createdAt',
        value: props.data.createdAt,
        icon: 'CalendarOutlined',
      },
    ];
    // 只展示有值的卡片，避免出现「-」占位
    return items.filter((item) => item.value !== undefined && item.value !== '');
  });
</script>

<style scoped lang="less">
  .profile-card {
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--sp-color-border-default);
    border-radius: 8px;
  }

  /* ---- banner ---- */
  .profile-banner {
    position: relative;
    // 降低横幅高度，配合下方 hero 上移，缩短 profile-card 总高（反馈 #7）。
    height: 64px;
    overflow: hidden;
    background: linear-gradient(
      135deg,
      rgb(var(--sp-primary-rgb-6)) 0%,
      rgb(var(--sp-primary-rgb-4)) 60%,
      rgb(var(--sp-primary-rgb-3)) 100%
    );
  }

  .banner-orb {
    position: absolute;
    border-radius: 50%;
    opacity: 0.16;
    background: #fff;
  }

  .banner-orb--1 {
    width: 220px;
    height: 220px;
    top: -110px;
    right: -40px;
    animation: banner-orb-drift 9s ease-in-out infinite alternate;
  }

  .banner-orb--2 {
    width: 140px;
    height: 140px;
    top: 24px;
    right: 180px;
    opacity: 0.1;
    animation: banner-orb-drift 7s ease-in-out infinite alternate-reverse;
  }

  @keyframes banner-orb-drift {
    from {
      transform: translate3d(0, 0, 0);
    }

    to {
      transform: translate3d(-18px, 10px, 0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .banner-orb--1,
    .banner-orb--2 {
      animation: none;
    }
  }

  /* ---- body / hero ---- */
  .profile-body {
    padding: 0 24px 16px;
  }

  .profile-hero {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    margin-top: -34px;
    min-width: 0;
  }

  .info-avatar {
    flex: 0 0 auto;
    cursor: pointer;
    border: 4px solid var(--sp-color-surface-container);
    box-shadow: 0 2px 12px rgb(0 0 0 / 12%);
    background: var(--sp-color-surface-container);
  }

  .profile-meta {
    min-width: 0;
    padding-top: 38px;
    flex: 1;
  }

  .profile-name-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .profile-name {
    overflow: hidden;
    color: var(--sp-color-text-primary);
    font-size: 20px;
    font-weight: 600;
    line-height: 28px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .type-tag {
    flex: 0 0 auto;
    border-radius: 4px;
  }

  .profile-username {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 2px;
    overflow: hidden;
    color: var(--sp-color-text-tertiary);
    font-size: 13px;
    line-height: 20px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .profile-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 8px;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 10px;
    font-size: 12px;
    line-height: 20px;
    color: var(--sp-color-text-secondary);
    background: var(--sp-color-fill-selected);
    border-radius: 10px;
  }

  .meta-icon {
    flex: 0 0 auto;
    font-size: 14px;
    color: var(--sp-color-text-tertiary);
  }

  .profile-divider {
    margin: 16px 0;
    border-top: 1px solid var(--sp-color-border-default);
  }

  /* ---- info grid ---- */
  .info-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px 24px;
    margin: 0;
  }

  .info-cell {
    min-width: 0;
    padding: 10px 12px;
    background: var(--sp-color-fill-subtle);
    border-radius: 8px;
    transition: background-color 0.2s;

    &:hover {
      background: var(--sp-color-fill-selected);
    }
  }

  .info-label {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0 0 4px;
    font-size: 12px;
    color: var(--sp-color-text-tertiary);
    line-height: 18px;
  }

  .info-icon {
    flex: 0 0 auto;
    font-size: 14px;
    color: rgb(var(--sp-primary-rgb-5));
  }

  .info-value {
    display: flex;
    align-items: center;
    gap: 4px;
    margin: 0;
    overflow: hidden;
    font-size: 13px;
    font-weight: 500;
    color: var(--sp-color-text-primary);
    line-height: 20px;

    > span {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .verified-badge {
    flex: 0 0 auto;
    font-size: 14px;
    color: var(--sp-success-6);
  }

  @media (max-width: 900px) {
    .info-grid {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  @media (max-width: 576px) {
    .info-grid {
      grid-template-columns: 1fr;
    }

    .profile-hero {
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .profile-meta {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding-top: 0;
    }

    .profile-name-row {
      justify-content: center;
    }
  }
</style>

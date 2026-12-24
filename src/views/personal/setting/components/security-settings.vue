<template>
  <div class="security-settings">
    <SpATabs v-model:active-key="activeSection" type="line" size="small" :items="securityTabs" destroy-on-hidden>
      <template #contentRender="{ item }">
        <template v-if="item.key === 'methods'">
          <section class="security-section">
            <SectionHeading
              :title="translate('userSetting.security.section.methods')"
              :description="translate('userSetting.security.section.methodsSubtitle')"
            />

            <SettingRow
              icon="blue"
              :title="translate('userSetting.SecuritySettings.form.label.password')"
              :description="translate('userSetting.SecuritySettings.placeholder.password')"
              :status="{ text: translate('userSetting.security.status.enabled'), color: 'blue' }"
            >
              <template #icon><SpIcon name="icon-lock" /></template>
              <template #actions>
                <SpAButton type="primary" size="small" @click="passwordVisible = true">
                  {{ translate('userSetting.SecuritySettings.button.update') }}
                </SpAButton>
              </template>
            </SettingRow>

            <SettingRow
              icon="purple"
              :title="translate('userSetting.SecuritySettings.form.label.totp')"
              :description="totpDescription"
              :status="{
                text: state.totpBound ? translate('userSetting.security.status.bound') : translate('userSetting.security.status.unbound'),
                color: state.totpBound ? 'success' : 'default',
              }"
            >
              <template #icon><SpIcon name="icon-safe" /></template>
              <template #actions>
                <SpASpin v-if="state.loading && !state.loaded" size="large" />
                <SpAButton v-else-if="!state.totpBound" type="primary" size="small" @click="totpVisible = true">
                  {{ translate('userSetting.SecuritySettings.button.settings') }}
                </SpAButton>
                <SpAPopconfirm
                  v-else
                  :title="translate('userSetting.SecuritySettings.unbindTitle')"
                  :description="translate('userSetting.SecuritySettings.unbindConfirm')"
                  :ok-button-props="DANGER_OK_BUTTON_PROPS"
                  :ok-text="translate('userSetting.SecuritySettings.unbindConfirmButton')"
                  :cancel-text="translate('userSetting.cancel')"
                  @confirm="handleUnbind('TOTP')"
                >
                  <SpAButton type="text" danger size="small" :loading="unbinding === 'TOTP'">
                    {{ translate('userSetting.SecuritySettings.button.unbind') }}
                  </SpAButton>
                </SpAPopconfirm>
              </template>
            </SettingRow>

            <SettingRow
              v-if="smsApplicable"
              icon="green"
              :title="translate('userSetting.SecuritySettings.form.label.phone')"
              :description="smsDescription"
              :status="{
                text: state.smsBound ? translate('userSetting.security.status.bound') : translate('userSetting.security.status.unbound'),
                color: state.smsBound ? 'success' : 'default',
              }"
            >
              <template #icon><SpIcon name="icon-mobile" /></template>
              <template #actions>
                <SpASpin v-if="state.loading && !state.loaded" size="large" />
                <SpAButton v-else-if="!state.smsBound" type="primary" size="small" @click="smsVisible = true">
                  {{ translate('userSetting.SecuritySettings.button.settings') }}
                </SpAButton>
                <SpAPopconfirm
                  v-else
                  :title="translate('userSetting.SecuritySettings.unbindTitle')"
                  :description="translate('userSetting.SecuritySettings.unbindConfirm')"
                  :ok-button-props="DANGER_OK_BUTTON_PROPS"
                  :ok-text="translate('userSetting.SecuritySettings.unbindConfirmButton')"
                  :cancel-text="translate('userSetting.cancel')"
                  @confirm="handleUnbind('SMS_OTP')"
                >
                  <SpAButton type="text" danger size="small" :loading="unbinding === 'SMS_OTP'">
                    {{ translate('userSetting.SecuritySettings.button.unbind') }}
                  </SpAButton>
                </SpAPopconfirm>
              </template>
            </SettingRow>

            <PasskeySettings v-if="passkeyApplicable" />
          </section>
        </template>

        <template v-if="item.key === 'contact'">
          <section class="security-section">
            <SectionHeading
              :title="translate('userSetting.security.contact.title')"
              :description="translate('userSetting.security.contact.subtitle')"
            />

            <SettingRow
              icon="green"
              :title="translate('userSetting.security.contact.phone')"
              :description="phoneDescription"
              :status="{
                text: phoneVerified
                  ? translate('userSetting.basicInfo.contact.verified')
                  : translate('userSetting.basicInfo.contact.unverified'),
                color: phoneVerified ? 'success' : 'orange',
              }"
            >
              <template #icon><SpIcon name="icon-mobile" /></template>
              <template #actions>
                <SpAButton type="primary" size="small" :loading="refreshingContact === 'phone'" @click="openContactChange('phone')">
                  {{ translate('userSetting.SecuritySettings.button.update') }}
                </SpAButton>
              </template>
            </SettingRow>

            <SettingRow
              icon="orange"
              :title="translate('userSetting.security.contact.email')"
              :description="emailValue || translate('userSetting.SecuritySettings.placeholder.email')"
              :status="{
                text: emailStatusKey,
                color: emailVerified ? 'success' : emailValue ? 'orange' : 'default',
              }"
            >
              <template #icon><SpIcon name="icon-email" /></template>
              <template #actions>
                <SpAButton type="primary" size="small" :loading="refreshingContact === 'email'" @click="openContactChange('email')">
                  {{ translate('userSetting.SecuritySettings.button.update') }}
                </SpAButton>
              </template>
            </SettingRow>
          </section>
        </template>

        <template v-if="item.key === 'recovery'">
          <section class="security-section">
            <SectionHeading
              :title="translate('userSetting.security.section.recovery')"
              :description="translate('userSetting.security.section.recoverySubtitle')"
            />

            <RecoveryCodes v-if="recoveryApplicable" />

            <SettingRow
              icon="orange"
              :title="translate('userSetting.SecuritySettings.form.label.email')"
              :description="
                emailValue
                  ? `${translate('userSetting.SecuritySettings.boundEmail')}${emailValue}`
                  : translate('userSetting.SecuritySettings.placeholder.email')
              "
              :status="{
                text: emailStatusKey,
                color: emailVerified ? 'success' : emailValue ? 'orange' : 'default',
              }"
            >
              <template #icon><SpIcon name="icon-email" /></template>
            </SettingRow>
          </section>
        </template>

        <template v-if="item.key === 'social'">
          <section class="security-section">
            <SocialBindings />
          </section>
        </template>
      </template>
    </SpATabs>

    <change-password-modal v-model:open="passwordVisible" :data="data" @success="handlePasswordChanged" />
    <totp-settings-modal v-model:open="totpVisible" @success="reload" />
    <sms-verification-modal v-model:open="smsVisible" @success="reload" />
    <contact-change-modal v-model:open="contactVisible" :channel="contactChannel" @success="handleContactChanged" />
  </div>
</template>

<script lang="ts" setup>
  import { computed, PropType, ref } from 'vue';
  import { DANGER_OK_BUTTON_PROPS } from '@/utils/danger-button-props';
  import { useUserStore } from '@/store';
  import useUser from '@/hooks/user';
  import { desensitizationEmail, desensitizationMobile } from '@/utils/util';
  import { UserInfo } from '@/store/modules/user/types';
  import { translate } from '@/locale';
  import { message as Message } from 'antdv-next';
  import { disableVerificationCredential } from '@/api/verification-credentials';
  import SectionHeading from './section-heading.vue';
  import SettingRow from './setting-row.vue';
  import ChangePasswordModal from './change-password-modal.vue';
  import TotpSettingsModal from './totp-settings-modal.vue';
  import SmsVerificationModal from './sms-verification-modal.vue';
  import PasskeySettings from './passkey-settings.vue';
  import SocialBindings from './social-bindings.vue';
  import RecoveryCodes from './recovery-codes.vue';
  import ContactChangeModal from './contact-change-modal.vue';
  import { useSecurityOverview } from '../composables/security-overview';

  /**
   * 安全设置：登录与认证方式 / 联系方式变更 / 恢复与兜底 / 社交绑定 四个子导航。
   *
   * <p>子导航是卡片内上下排列的 Tab，激活状态保存在组件内部，不写入路由参数。
   * 各方式的绑定状态统一取自页面级概览状态，绑定、解绑或作废后调用同一次 reload，
   * 避免同一屏出现互相矛盾的状态。登录历史与授权管理已迁移到「登录与活动」「授权管理」一级 Tab。</p>
   */
  const props = defineProps({
    data: {
      type: Object as PropType<UserInfo>,
      default() {
        return {};
      },
    },
  });

  const userStore = useUserStore();
  const { state, reload } = useSecurityOverview();
  const passwordVisible = ref(false);
  const totpVisible = ref(false);
  const smsVisible = ref(false);
  const contactVisible = ref(false);
  const contactChannel = ref<'phone' | 'email'>('phone');
  const refreshingContact = ref('');
  const unbinding = ref('');

  const activeSection = ref('methods');
  const securityTabs = computed(() => [
    { key: 'methods', label: translate('userSetting.security.section.methods') },
    { key: 'contact', label: translate('userSetting.security.contact.title') },
    { key: 'recovery', label: translate('userSetting.security.section.recovery') },
    { key: 'social', label: translate('userSetting.security.social.title') },
  ]);

  /**
   * 按服务端能力决定是否展示对应设置行。
   *
   * <p>与右侧概览卡同源：租户未启用短信、或未配置 WebAuthn RP（Passkey）时，对应的绑定入口不再展示，
   * 避免用户点进去只得到"未启用"失败；已绑定的凭据服务端仍会下发该方式，保证可解绑/可管理。</p>
   */
  const applicable = (method: string) => state.applicableMethods.includes(method);
  const smsApplicable = computed(() => applicable('SMS_OTP'));
  const passkeyApplicable = computed(() => applicable('WEBAUTHN'));
  const recoveryApplicable = computed(() => applicable('RECOVERY_CODE'));

  const mobile = computed(() => (props.data.phoneNumber ? desensitizationMobile(props.data.phoneNumber as string) : ''));
  const emailValue = computed(() => (props.data.email ? desensitizationEmail(props.data.email as string) : ''));
  const phoneVerified = computed(() => props.data.phoneNumberVerified === true);
  const emailVerified = computed(() => props.data.emailVerified === true);
  const emailStatusKey = computed(() => {
    if (emailVerified.value) return translate('userSetting.basicInfo.contact.verified');
    return emailValue.value ? translate('userSetting.basicInfo.contact.unverified') : translate('userSetting.security.status.unbound');
  });
  const totpDescription = computed(() =>
    state.totpBound ? translate('userSetting.SecuritySettings.totpBound') : translate('userSetting.SecuritySettings.totpUnbound'),
  );

  // 附加验证手机号以已绑定凭据为准；仅有资料手机号时如实标注为账号手机，不冒充已验证绑定。
  const smsDescription = computed(() => {
    if (state.smsMaskedTarget) return `${translate('userSetting.SecuritySettings.boundPhone')}${state.smsMaskedTarget}`;
    if (mobile.value) return `${translate('userSetting.security.methods.profilePhone')}${mobile.value}`;
    return translate('userSetting.SecuritySettings.unboundPhone');
  });

  const phoneDescription = computed(() => mobile.value || translate('userSetting.SecuritySettings.unboundPhone'));

  const handleUnbind = async (verificationMethod: string) => {
    unbinding.value = verificationMethod;
    try {
      await disableVerificationCredential(verificationMethod);
      Message.success(translate('userSetting.SecuritySettings.unbindSuccess'));
      await reload();
    } catch {
      // 失败原因（如「不能停用最后一个生效验证因子」）已由全局请求错误处理器展示，不再追加泛化提示。
    } finally {
      unbinding.value = '';
    }
  };

  // 改密成功后需要重新登录（旧 token 失效）
  const handlePasswordChanged = async () => {
    await useUser().logout();
  };

  const openContactChange = (channel: 'phone' | 'email') => {
    contactChannel.value = channel;
    contactVisible.value = true;
  };

  // 联系方式确认成功后刷新 BFF 会话快照，让基础资料、用户卡片和安全设置同源更新。
  const handleContactChanged = async (channel: 'phone' | 'email') => {
    refreshingContact.value = channel;
    try {
      await userStore.info();
      await reload();
    } finally {
      refreshingContact.value = '';
    }
  };
</script>

<style scoped lang="less">
  // 二级 Tab 的标签栏在上、内容在下，内容区统一留出 20px 顶部间距。

  .security-section + .security-section {
    margin-top: 28px;
  }
</style>

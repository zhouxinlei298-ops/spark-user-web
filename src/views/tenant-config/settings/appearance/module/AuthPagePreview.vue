<template>
  <div
    class="auth-preview"
    :class="[`variant-${variant}`, backgroundClass, { 'is-portal': portal }]"
    :style="previewStyle"
    aria-hidden="true"
  >
    <template v-if="portal">
      <div class="preview-portal-head">{{ displayName }} · 安全认证 · 权限可控 · 一站通行</div>
      <div class="preview-portal-body">
        <div class="preview-portal-card preview-card-surface">
          <strong>{{ heading }}</strong>
          <span>{{ subheading }}</span>
          <div v-for="field in fields" :key="field.label" class="preview-field" :class="{ 'is-checkbox': field.kind === 'checkbox' }">
            <i class="preview-field-mark" />{{ field.label }}
          </div>
          <ul v-if="scopeRows.length" class="preview-scope">
            <li v-for="scope in scopeRows" :key="scope">{{ scope }}</li>
          </ul>
          <div class="preview-action">{{ actionText }}</div>
        </div>
      </div>
      <div class="preview-portal-foot">隐私 · 服务条款 · 安全认证</div>
    </template>

    <template v-else>
      <div class="preview-card-surface">
        <strong>{{ heading }}</strong>
        <span>{{ subheading }}</span>
        <div v-for="field in fields" :key="field.label" class="preview-field" :class="{ 'is-checkbox': field.kind === 'checkbox' }">
          <i class="preview-field-mark" />{{ field.label }}
        </div>
        <ul v-if="scopeRows.length" class="preview-scope">
          <li v-for="scope in scopeRows" :key="scope">{{ scope }}</li>
        </ul>
        <div class="preview-action">{{ actionText }}</div>
      </div>
    </template>
  </div>
</template>

<script lang="ts" setup>
  import { computed } from 'vue';

  type PreviewPage = 'login' | 'register' | 'consent' | 'mfa' | 'forgotPassword';
  type PreviewField = { label: string; kind: 'text' | 'password' | 'checkbox' };

  /**
   * 认证页外观缩略预览
   *
   * <p>按页面类型渲染代表性的表单结构，只消费外观 token（圆角 / 表面透明度 / 密度 / 字体 / 主色），
   * 不读取 interaction 上下文、不发起任何认证或注册请求。</p>
   */
  const props = withDefaults(
    defineProps<{
      /** 品牌展示名 */
      displayName: string;
      /** 登录页标题（其它页面作为兜底标题） */
      title: string;
      /** 登录页说明（其它页面作为兜底说明） */
      description: string;
      /** 预览的页面类型 */
      page?: PreviewPage;
      /** 是否为门户表单布局 */
      portal: boolean;
      /** 背景预设对应的 class（如 preview-calm-blue） */
      backgroundClass: string;
      /** 尺寸：缩略 / 放大 */
      variant?: 'thumb' | 'large';
      /** 由 buildAuthPageStyle 得到的外观 token 变量 */
      previewStyle?: Record<string, string>;
    }>(),
    { page: 'login', variant: 'thumb', previewStyle: () => ({}) },
  );

  const PAGE_TITLES: Record<PreviewPage, string> = {
    login: '',
    register: '注册账号',
    consent: '授权确认',
    mfa: '安全验证',
    forgotPassword: '找回密码',
  };
  const PAGE_SUBTITLES: Record<PreviewPage, string> = {
    login: '',
    register: '根据租户注册策略创建账号',
    consent: '以下第三方应用正在请求访问',
    mfa: '请输入动态验证码完成安全校验',
    forgotPassword: '通过邮箱验证码重置密码',
  };
  const PAGE_ACTIONS: Record<PreviewPage, string> = {
    login: '继续登录',
    register: '注册',
    consent: '同意授权',
    mfa: '安全验证',
    forgotPassword: '重置密码',
  };
  const PAGE_FIELDS: Record<PreviewPage, PreviewField[]> = {
    login: [
      { label: '账号', kind: 'text' },
      { label: '密码', kind: 'password' },
    ],
    register: [
      { label: '账号 / 邮箱', kind: 'text' },
      { label: '密码', kind: 'password' },
      { label: '确认密码', kind: 'password' },
      { label: '我已阅读并同意服务条款与隐私政策', kind: 'checkbox' },
    ],
    consent: [],
    mfa: [{ label: '动态验证码', kind: 'text' }],
    forgotPassword: [
      { label: '邮箱', kind: 'text' },
      { label: '验证码', kind: 'text' },
      { label: '新密码', kind: 'password' },
    ],
  };

  const fields = computed(() => PAGE_FIELDS[props.page]);
  const scopeRows = computed(() => (props.page === 'consent' ? ['读取你的基础资料', '访问你的组织与角色信息', '在你离线时维持会话'] : []));
  const heading = computed(() => PAGE_TITLES[props.page] || props.displayName);
  const subheading = computed(() => PAGE_SUBTITLES[props.page] || props.description);
  const actionText = computed(() => PAGE_ACTIONS[props.page]);
</script>

<style lang="less" scoped>
  .auth-preview {
    display: grid;
    // 必须给出确定列宽，否则卡片里的 min(100%, …) 会退化成内容收缩宽度（被压扁）。
    grid-template-columns: minmax(0, 1fr);
    place-content: center;
    justify-items: center;
    // 浅色背景下预览自身也是白/近白，靠明显的描边 + 投影区分「渲染范围」。
    border: 1px solid var(--sp-color-border-strong);
    border-radius: 6px;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
    font-family: var(--oauth-font-family);
    text-align: center;

    strong {
      max-width: 100%;
      overflow: hidden;
      color: var(--oauth-text-heading);
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    span {
      max-width: 100%;
      overflow: hidden;
      color: var(--oauth-text-body);
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .variant-thumb {
    min-height: 176px;
    padding: calc(14px * var(--oauth-stage-density));

    strong {
      font-size: 17px;
    }

    span {
      margin-top: 6px;
      font-size: 12px;
    }
  }

  .variant-large {
    min-height: 520px;
    padding: calc(40px * var(--oauth-stage-density)) calc(32px * var(--oauth-stage-density));

    strong {
      font-size: 24px;
    }

    span {
      margin-top: 10px;
      font-size: 14px;
    }
  }

  // 预览卡片实时消费外观 token：圆角 / 表面透明度 / 密度 / 字体，改一项变一项。
  .preview-card-surface {
    display: grid;
    width: min(100%, 240px);
    justify-items: center;
    padding: calc(18px * var(--oauth-stage-density)) calc(16px * var(--oauth-stage-density));
    border-radius: var(--oauth-card-radius);
    background: rgba(var(--oauth-surface-rgb), var(--oauth-surface-alpha));
  }

  .variant-large .preview-card-surface {
    width: min(100%, 420px);
    padding: calc(34px * var(--oauth-stage-density)) calc(30px * var(--oauth-stage-density));
  }

  .preview-field {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 8px;
    margin-top: 12px;
    padding: 0 10px;
    overflow: hidden;
    border: 1px solid var(--oauth-input-border);
    border-radius: var(--oauth-input-radius);
    background: var(--oauth-input-bg);
    color: var(--oauth-text-secondary);
    font-size: 12px;
    line-height: 34px;
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .variant-large .preview-field {
    margin-top: 16px;
    padding: 0 12px;
    font-size: 13px;
    line-height: 42px;
  }

  .preview-field.is-checkbox {
    border-color: transparent;
    background: transparent;
    color: var(--oauth-text-label);
  }

  .preview-field-mark {
    width: 10px;
    height: 10px;
    flex: none;
    border: 1.5px solid var(--oauth-input-border);
    border-radius: 3px;
  }

  .preview-field.is-checkbox .preview-field-mark {
    border-color: var(--oauth-primary);
  }

  .preview-scope {
    display: grid;
    gap: 6px;
    width: 100%;
    padding: 10px 12px;
    margin: 14px 0 0;
    border: 1px solid var(--oauth-divider);
    border-radius: var(--oauth-input-radius);
    background: var(--oauth-input-bg);
    color: var(--oauth-text-label);
    font-size: 12px;
    list-style: none;
    text-align: left;
  }

  .variant-large .preview-scope {
    gap: 8px;
    padding: 14px 16px;
    margin-top: 18px;
    font-size: 13px;
  }

  .preview-action {
    width: 100%;
    height: 36px;
    margin-top: 20px;
    border-radius: var(--oauth-input-radius);
    background: var(--oauth-btn-gradient);
    box-shadow: var(--oauth-btn-shadow);
    color: var(--oauth-btn-ink);
    font-size: 14px;
    font-weight: 600;
    line-height: 36px;
  }

  .variant-large .preview-action {
    height: 44px;
    margin-top: 26px;
    font-size: 15px;
    line-height: 44px;
  }

  .preview-calm-blue {
    background: linear-gradient(135deg, #eef5ff, #f7f9fc, #e7efff);
  }

  .preview-aurora {
    background: linear-gradient(135deg, #eefaf6, #f6f8ff, #e9efff);
  }

  .preview-graphite {
    background: linear-gradient(135deg, #f1f3f6, #f8f9fb, #e8ebf0);
  }

  .preview-portal-blue {
    background: linear-gradient(135deg, #bcdbf9, #a8d0f8, #a5ccf5);
  }

  .preview-minimal {
    border-style: dashed;
  }

  .auth-preview.is-portal {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    padding: 0;
    border-radius: 2px;
    background: #a8d0f8;
    background-image:
      radial-gradient(circle at 12% 18%, rgba(255, 255, 255, 0.42), transparent 30%),
      radial-gradient(circle at 72% 82%, rgba(2, 77, 134, 0.16), transparent 36%),
      linear-gradient(135deg, #bcdbf9 0%, #a8d0f8 48%, #a5ccf5 100%);
  }

  .preview-portal-head,
  .preview-portal-foot {
    overflow: hidden;
    padding: 10px 12px;
    background: rgb(var(--oauth-surface-rgb));
    color: var(--oauth-text-body);
    font-size: 10px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .preview-portal-head {
    border-bottom: 1px solid rgba(219, 226, 238, 0.92);
    color: var(--oauth-text-heading);
    font-weight: 600;
  }

  .preview-portal-foot {
    border-top: 1px solid rgba(219, 226, 238, 0.72);
    text-align: center;
  }

  .preview-portal-body {
    display: grid;
    flex: 1;
    align-items: center;
    justify-items: end;
    padding: 14px;
  }

  .variant-large .preview-portal-head,
  .variant-large .preview-portal-foot {
    padding: 14px 20px;
    font-size: 12px;
  }

  .variant-large .preview-portal-body {
    padding: 24px 40px;
  }

  .preview-portal-card {
    box-shadow: 0 12px 26px rgba(20, 49, 99, 0.18);
  }

  // 门户表单卡片在真实页面上是不透明白色；预览同步为不透明。
  // 宽度与其它布局保持一致（都由 .preview-card-surface 决定），避免切换布局时预览卡片忽宽忽窄。
  .auth-preview.is-portal .preview-card-surface {
    padding: calc(14px * var(--oauth-stage-density)) calc(12px * var(--oauth-stage-density));
    background: rgb(var(--oauth-surface-rgb));
  }

  .auth-preview.is-portal.variant-large .preview-card-surface {
    padding: calc(26px * var(--oauth-stage-density)) calc(24px * var(--oauth-stage-density));
  }
</style>

<template>
  <div class="auth-page-appearance">
    <SpAlert
      class="boundary-alert"
      type="info"
      show-icon
      title="认证页品牌配置独立于登录、注册、MFA 与 OAuth/OIDC 协议策略，仅影响公开认证页视觉呈现。"
    />

    <div class="appearance-toolbar">
      <div class="toolbar-status">
        <SpATag :color="publishedVersion ? 'success' : 'default'">
          {{ publishedVersion ? `已发布 v${publishedVersion}` : '未发布' }}
        </SpATag>
        <span class="toolbar-hint">草稿保存后才可发布；只读预览打开公开认证页外壳，不发起认证请求。</span>
      </div>
      <SpASpace>
        <SpAButton @click="load">
          <template #icon><SpIcon name="icon-refresh" /></template>
          刷新
        </SpAButton>
        <SpAButton class="warning-text" :loading="resetting" :disabled="loading || saving" @click="resetProfile">
          <template #icon><SpIcon name="icon-refresh" /></template>
          重置并发布
        </SpAButton>
        <SpAButton :disabled="loading || saving" @click="openReadonlyPreview">只读预览</SpAButton>
        <SpAButton :loading="saving" :disabled="loading" @click="saveDraft">
          <template #icon><SpIcon name="icon-save" /></template>
          保存草稿
        </SpAButton>
        <SpAButton type="primary" :loading="publishing" :disabled="loading || saving" @click="publishDraft">
          <template #icon><SpIcon name="icon-send" /></template>
          发布
        </SpAButton>
      </SpASpace>
    </div>

    <div class="workspace">
      <SpASpin :spinning="Boolean(loading)" :classes="{ root: 'editor-surface' }">
        <SpAForm :model="form" layout="vertical" class="appearance-form appearance-form--grid">
          <SpATabs v-model:active-key="activeConfigTab" type="line" :items="configTabs" destroy-on-hidden>
            <template #contentRender="{ item }">
              <section v-if="item.key === 'brand'" class="form-section">
                <SpAFormItem label="租户展示名" required>
                  <SpAInput
                    v-model:value="form.base.displayName"
                    :max-length="limits.displayName || 80"
                    show-count
                    placeholder="Apollo Identity"
                  />
                </SpAFormItem>
                <SpAFormItem label="受控 Logo" extra="仅允许 PNG、JPEG、WebP，最大 2MB；保存前仍会做租户归属校验。">
                  <div class="asset-editor">
                    <img
                      v-if="form.base.logoAssetId"
                      class="asset-preview logo"
                      :src="`/public/auth-assets/${form.base.logoAssetId}`"
                      alt="当前 Logo 预览"
                    />
                    <SpFileUpload
                      :action="AUTH_PAGE_ASSET_UPLOAD_ACTION"
                      accept="image/png,image/jpeg,image/webp"
                      :data="{ type: 'LOGO' }"
                      :limit="0"
                      :show-upload-list="false"
                      :confirm-before-upload="false"
                      :before-upload="validateAppearanceAsset"
                      :get-headers="fileUploadHeaders"
                      :response-contract="assetResponseContract"
                      notify="success"
                      button-text="选择文件"
                      upload-success-message="Logo 已上传，保存草稿后生效"
                      @event="handleLogoUploadEvent"
                    />
                    <SpAButton v-if="form.base.logoAssetId" @click="form.base.logoAssetId = undefined">清除引用</SpAButton>
                  </div>
                </SpAFormItem>
                <SpAFormItem label="登录页标题" required>
                  <SpAInput
                    v-model:value="form.base.content['zh-CN']['login.title']"
                    :max-length="limits['login.title'] || 60"
                    show-count
                  />
                  <template v-if="basePortalLayout" #extra>门户表单布局不渲染介绍区，标题仅用于其它布局与管理台预览。</template>
                </SpAFormItem>
                <SpAFormItem class="form-item--full" label="登录页说明" required>
                  <SpATextarea
                    v-model:value="form.base.content['zh-CN']['login.description']"
                    :max-length="limits['login.description'] || 160"
                    :auto-size="{ minRows: 2, maxRows: 4 }"
                    show-count
                  />
                  <template v-if="basePortalLayout" #extra>门户表单布局不渲染该说明文案。</template>
                </SpAFormItem>
                <SpAFormItem label="英文标题（en-US）">
                  <SpAInput v-model:value="form.base.content['en-US']['login.title']" :max-length="60" show-count />
                </SpAFormItem>
                <SpAFormItem class="form-item--full" label="英文说明（en-US）">
                  <SpATextarea
                    v-model:value="form.base.content['en-US']['login.description']"
                    :max-length="160"
                    :auto-size="{ minRows: 2, maxRows: 4 }"
                    show-count
                  />
                </SpAFormItem>
                <SpAFormItem label="页脚版权">
                  <SpAInput v-model:value="form.base.content['zh-CN']['footer.copyright']" :max-length="40" show-count />
                </SpAFormItem>
              </section>

              <section v-else-if="item.key === 'tokens'" class="form-section">
                <SpAFormItem label="主色" required :extra="colorHint">
                  <div class="color-editor">
                    <button
                      v-for="color in presetColors"
                      :key="color"
                      class="color-swatch"
                      :class="{ active: form.base.tokens.primaryColor === color }"
                      :style="{ background: color }"
                      type="button"
                      :aria-label="`选择主色 ${color}`"
                      @click="form.base.tokens.primaryColor = color"
                    ></button>
                    <SpAColorPicker
                      :value="form.base.tokens.primaryColor"
                      value-format="hex"
                      format="hex"
                      disabled-alpha
                      disabled-format
                      class="color-picker"
                      @update:value="(value) => setHexToken('primaryColor', value)"
                    />
                  </div>
                </SpAFormItem>
                <SpAFormItem label="强调色" required :extra="accentColorHint">
                  <SpAColorPicker
                    :value="form.base.tokens.accentColor"
                    value-format="hex"
                    format="hex"
                    disabled-alpha
                    disabled-format
                    class="color-picker"
                    @update:value="(value) => setHexToken('accentColor', value)"
                  />
                </SpAFormItem>
                <SpAFormItem
                  label="表面透明度"
                  :extra="
                    basePortalLayout ? '门户表单卡片固定为不透明白色，此选项仅对其它布局生效' : `当前 ${form.base.tokens.surfaceAlpha}`
                  "
                >
                  <SpASlider
                    :model-value="Number(form.base.tokens.surfaceAlpha)"
                    :min="0.8"
                    :max="1"
                    :step="0.01"
                    :disabled="basePortalLayout"
                    @update:model-value="(value) => setToken('surfaceAlpha', value)"
                  />
                </SpAFormItem>
                <SpAFormItem
                  label="圆角"
                  :extra="basePortalLayout ? '门户表单卡片按 V2 视觉固定为 22px 圆角，此选项仅对其它布局生效' : undefined"
                >
                  <SpARadioGroup
                    :model-value="String(form.base.tokens.radius)"
                    option-type="button"
                    :disabled="basePortalLayout"
                    @change="($event) => setToken('radius', $event.target.value)"
                  >
                    <SpARadioButton value="SMALL">小</SpARadioButton>
                    <SpARadioButton value="MEDIUM">中</SpARadioButton>
                    <SpARadioButton value="LARGE">大</SpARadioButton>
                  </SpARadioGroup>
                </SpAFormItem>
                <SpAFormItem label="密度">
                  <SpARadioGroup
                    :model-value="String(form.base.tokens.density)"
                    option-type="button"
                    @change="($event) => setToken('density', $event.target.value)"
                  >
                    <SpARadioButton value="COMFORTABLE">舒适</SpARadioButton>
                    <SpARadioButton value="COMPACT">紧凑</SpARadioButton>
                  </SpARadioGroup>
                </SpAFormItem>
                <SpAFormItem label="字体系统">
                  <SpARadioGroup
                    :model-value="String(form.base.tokens.typography)"
                    option-type="button"
                    @change="($event) => setToken('typography', $event.target.value)"
                  >
                    <SpARadioButton value="SYSTEM">系统</SpARadioButton>
                    <SpARadioButton value="MODERN">现代</SpARadioButton>
                  </SpARadioGroup>
                </SpAFormItem>
                <SpAFormItem class="form-item--full" label="布局" required>
                  <SpARadioGroup v-model:value="form.base.layout.variant" option-type="button">
                    <SpARadioButton v-for="option in layoutOptions" :key="option.value" :value="option.value">
                      {{ option.label }}
                    </SpARadioButton>
                  </SpARadioGroup>
                  <template v-if="basePortalLayout" #extra>
                    白色顶栏与底栏 + 低饱和蓝主体 + 右侧 430px 单列卡片；不渲染介绍与侧栏，服务端会拒绝 aside 槽位组件。该布局下仅「主色 /
                    密度 / 字体系统 / 背景资产 / 顶部栏颜色」会改变公开页效果。
                  </template>
                </SpAFormItem>
                <SpAFormItem
                  v-if="basePortalLayout"
                  class="form-item--full"
                  label="顶部栏颜色"
                  :extra="'留空 = 与底栏同色（平台默认）；顶栏文字与描边按底色亮度自动切换（深色底用白字、浅色底用深色字）'"
                >
                  <div class="color-editor">
                    <button
                      v-for="color in topBarPresetColors"
                      :key="color"
                      class="color-swatch"
                      :class="{ active: String(form.base.tokens.topBarColor).toLowerCase() === color.toLowerCase() }"
                      :style="{ background: color }"
                      type="button"
                      :aria-label="`选择顶部栏颜色 ${color}`"
                      @click="setToken('topBarColor', color)"
                    ></button>
                    <SpAInput
                      :value="String(form.base.tokens.topBarColor || '')"
                      class="color-input"
                      :max-length="7"
                      @update:value="(value) => setToken('topBarColor', value)"
                    />
                  </div>
                </SpAFormItem>
                <SpAFormItem label="背景类型" required>
                  <SpARadioGroup v-model:value="form.base.layout.background.kind">
                    <SpARadioButton value="PRESET">平台预设</SpARadioButton>
                    <SpARadioButton value="ASSET">受控资产</SpARadioButton>
                  </SpARadioGroup>
                </SpAFormItem>
                <SpAFormItem v-if="form.base.layout.background.kind === 'PRESET'" label="平台背景" required>
                  <SpARadioGroup v-model:value="form.base.layout.background.preset" option-type="button">
                    <SpARadioButton v-for="option in backgroundOptions" :key="option.value" :value="option.value">
                      {{ option.label }}
                    </SpARadioButton>
                  </SpARadioGroup>
                  <template v-if="basePortalLayout" #extra>门户表单布局主体固定为门户蓝；此处的背景预设仅对其它布局生效。</template>
                </SpAFormItem>
                <SpAFormItem v-else class="form-item--full" label="背景资产" required>
                  <div class="asset-editor">
                    <img
                      v-if="form.base.layout.background.assetId"
                      class="asset-preview background"
                      :src="`/public/auth-assets/${form.base.layout.background.assetId}`"
                      alt="当前背景预览"
                    />
                    <SpFileUpload
                      :action="AUTH_PAGE_ASSET_UPLOAD_ACTION"
                      accept="image/png,image/jpeg,image/webp"
                      :data="{ type: 'BACKGROUND' }"
                      :limit="0"
                      :show-upload-list="false"
                      :confirm-before-upload="false"
                      :before-upload="validateAppearanceAsset"
                      :get-headers="fileUploadHeaders"
                      :response-contract="assetResponseContract"
                      notify="success"
                      button-text="选择文件"
                      upload-success-message="背景已上传，保存草稿后生效"
                      @event="handleBackgroundUploadEvent"
                    />
                    <SpAButton v-if="form.base.layout.background.assetId" @click="form.base.layout.background.assetId = undefined"
                      >清除引用</SpAButton
                    >
                  </div>
                </SpAFormItem>
              </section>

              <section v-else-if="item.key === 'slots'" class="form-section">
                <AuthPageSlotEditor
                  v-model="form.base.slots"
                  class="form-item--full"
                  :components="capability?.components || []"
                  :disabled-slots="baseDisabledSlots"
                />
              </section>

              <section v-else-if="item.key === 'pages'" class="form-section pages-section">
                <SpATabs
                  v-model:active-key="selectedPage"
                  class="form-item--full"
                  type="line"
                  size="small"
                  :items="pageOverrideTabs"
                  destroy-on-hidden
                >
                  <template #contentRender="{ item: page }">
                    <SpACheckbox
                      :model-value="Boolean(form.pages?.[page.key])"
                      @change="($event) => setPageOverrideEnabled(page.key, $event.target.checked)"
                    >
                      启用{{ page.label }}覆盖
                    </SpACheckbox>
                    <template v-if="form.pages?.[page.key]">
                      <div class="override-grid">
                        <SpAFormItem label="主色覆盖">
                          <SpAInput v-model:value="form.pages[page.key]!.tokens!.primaryColor" :max-length="7" />
                        </SpAFormItem>
                        <SpAFormItem label="强调色覆盖">
                          <SpAInput v-model:value="form.pages[page.key]!.tokens!.accentColor" :max-length="7" />
                        </SpAFormItem>
                        <SpAFormItem label="布局覆盖">
                          <SpASelect v-model:value="form.pages[page.key]!.layout!.variant" :options="layoutOptions" />
                        </SpAFormItem>
                        <SpAFormItem label="背景预设覆盖">
                          <SpASelect v-model:value="form.pages[page.key]!.layout!.background.preset" :options="backgroundOptions" />
                        </SpAFormItem>
                        <SpAFormItem label="背景类型覆盖">
                          <SpARadioGroup v-model:value="form.pages[page.key]!.layout!.background.kind">
                            <SpARadioButton value="PRESET">平台预设</SpARadioButton>
                            <SpARadioButton value="ASSET">受控资产</SpARadioButton>
                          </SpARadioGroup>
                        </SpAFormItem>
                        <SpAFormItem v-if="form.pages[page.key]!.layout!.background.kind === 'ASSET'" label="页面背景资产覆盖">
                          <div class="asset-editor">
                            <img
                              v-if="form.pages[page.key]!.layout!.background.assetId"
                              class="asset-preview background"
                              :src="`/public/auth-assets/${form.pages[page.key]!.layout!.background.assetId}`"
                              alt="当前页面背景预览"
                            />
                            <SpFileUpload
                              :action="AUTH_PAGE_ASSET_UPLOAD_ACTION"
                              accept="image/png,image/jpeg,image/webp"
                              :data="{ type: 'BACKGROUND' }"
                              :limit="0"
                              :show-upload-list="false"
                              :confirm-before-upload="false"
                              :before-upload="validateAppearanceAsset"
                              :get-headers="fileUploadHeaders"
                              :response-contract="assetResponseContract"
                              notify="success"
                              button-text="选择文件"
                              upload-success-message="页面背景已上传，保存草稿后生效"
                              @event="handlePageBackgroundUploadEvent"
                            />
                          </div>
                        </SpAFormItem>
                        <SpAFormItem label="中文标题覆盖">
                          <SpAInput v-model:value="form.pages[page.key]!.content!['zh-CN']!['login.title']!" :max-length="60" />
                        </SpAFormItem>
                        <SpAFormItem label="英文标题覆盖">
                          <SpAInput v-model:value="form.pages[page.key]!.content!['en-US']!['login.title']!" :max-length="60" />
                        </SpAFormItem>
                        <SpAFormItem class="form-item--full" label="中文说明覆盖">
                          <SpAInput v-model:value="form.pages[page.key]!.content!['zh-CN']!['login.description']!" :max-length="160" />
                        </SpAFormItem>
                        <SpAFormItem class="form-item--full" label="英文说明覆盖">
                          <SpAInput v-model:value="form.pages[page.key]!.content!['en-US']!['login.description']!" :max-length="160" />
                        </SpAFormItem>
                      </div>
                      <AuthPageSlotEditor
                        v-if="form.pages[page.key]!.slots"
                        :model-value="form.pages[page.key]!.slots!"
                        :components="capability?.components || []"
                        :disabled-slots="pageDisabledSlots"
                        @update:model-value="(value) => (form.pages![page.key]!.slots = value)"
                      />
                    </template>
                  </template>
                </SpATabs>
              </section>
            </template>
          </SpATabs>
        </SpAForm>
      </SpASpin>

      <aside class="side-column">
        <section class="preview-surface">
          <header class="side-head">
            <h3>预览</h3>
            <SpAButton size="small" type="text" @click="previewModalVisible = true">
              <template #icon><SpIcon name="icon-expand" /></template>
              放大
            </SpAButton>
          </header>
          <button class="preview-thumb" type="button" aria-label="放大查看当前草稿预览" @click="previewModalVisible = true">
            <AuthPagePreview
              :display-name="form.base.displayName || 'Apollo Identity'"
              :title="form.base.content['zh-CN']['login.title'] || '统一身份登录'"
              :description="form.base.content['zh-CN']['login.description'] || '使用统一身份继续访问授权应用'"
              :portal="basePortalLayout"
              :background-class="previewBackgroundClass"
              :preview-style="previewStyle"
              variant="thumb"
            />
            <span class="preview-thumb-mask"><SpIcon name="icon-expand" /> 点击放大</span>
          </button>
        </section>

        <section class="revision-surface">
          <header class="side-head">
            <h3>发布历史</h3>
            <SpATag>{{ revisions.length }} 个版本</SpATag>
          </header>
          <SpATable
            row-key="version"
            :columns="revisionColumns"
            :data-source="revisions"
            :pagination="false"
            :scroll="{ x: 480, y: 260 }"
            size="small"
          >
            <template #bodyCell="{ record, column }">
              <template v-if="column.dataIndex === 'version'">
                <SpASpace size="small">
                  <span>v{{ record.version }}</span>
                  <SpATag v-if="record.version === publishedVersion" color="success">当前</SpATag>
                </SpASpace>
              </template>
              <template v-if="column.dataIndex === 'publishedAt'">{{ formatTime(record.publishedAt) }}</template>
              <template v-if="column.key === 'actions'">
                <SpAButton size="small" type="text" :disabled="record.version === publishedVersion" @click="rollback(record.version)">
                  <template #icon><SpIcon name="icon-refresh" /></template>
                  回滚
                </SpAButton>
              </template>
            </template>
          </SpATable>
        </section>
      </aside>
    </div>

    <SpAModal v-model:open="previewModalVisible" :width="960" :footer="false" title="认证页预览（当前草稿，未保存也生效）" unmount-on-close>
      <SpASegmented v-model:value="previewPage" :options="pageOptions" class="preview-page-switch" />
      <div class="preview-canvas">
        <p class="preview-canvas-caption"> 渲染范围：{{ previewPageLabel }}（模拟认证页外壳，不含真实认证逻辑） </p>
        <AuthPagePreview
          :display-name="form.base.displayName || 'Apollo Identity'"
          :title="form.base.content['zh-CN']['login.title'] || '统一身份登录'"
          :description="form.base.content['zh-CN']['login.description'] || '使用统一身份继续访问授权应用'"
          :page="previewPage"
          :portal="basePortalLayout"
          :background-class="previewBackgroundClass"
          :preview-style="previewStyle"
          variant="large"
        />
      </div>
    </SpAModal>

    <SpAModal
      v-model:open="readonlyVisible"
      width="100vw"
      wrap-class-name="tenant-appearance-readonly-modal"
      :footer="false"
      title="只读预览（已保存草稿）"
      unmount-on-close
    >
      <div class="readonly-toolbar">
        <SpARadioGroup v-model:value="readonlyPage" option-type="button" @change="loadReadonlyPreview()">
          <SpARadioButton v-for="item in pageOptions" :key="item.value" :value="item.value">{{ item.label }}</SpARadioButton>
        </SpARadioGroup>
        <span class="toolbar-hint">预览为公开认证页外壳，不读取 interaction_id，也不会发起认证或授权请求。</span>
      </div>
      <div class="readonly-canvas">
        <SpASpin class="readonly-surface" :spinning="Boolean(readonlyLoading)">
          <OauthStage v-if="readonlyAppearance" :preview-appearance="readonlyAppearance">
            <AuthPageReadonlyForm :page="readonlyPage" />
          </OauthStage>
        </SpASpin>
      </div>
    </SpAModal>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue';
  import { message as Message } from 'antdv-next';
  import {
    getAuthPageCapabilities,
    getTenantAuthPageProfile,
    getTenantAuthPageRevisions,
    previewTenantAuthPage,
    publishTenantAuthPage,
    rollbackTenantAuthPage,
    resetTenantAuthPage,
    saveTenantAuthPageDraft,
    type AuthPageCapability,
    type AuthPageDraft,
    type AuthPageOverride,
    type AuthPageSlotItem,
    type TenantAuthPageRevision,
  } from '@/api/tenant-auth-page';
  import type { AuthPageAppearance } from '@/api/public-auth';
  import type { UploadFileModel } from '@sparkzxl/shared-types';
  import { SpFileUpload, useEventHandle, type UploadEventMap } from '@sparkzxl/ui-components';
  import { defaultTokenContract, mergeTokenContract, resolveTokenValues } from '@sparkzxl/design-tokens';
  import type { TokenOverride } from '@sparkzxl/design-tokens';
  import themeOverride from '@/config/theme-override.json';
  import { buildAuthPageStyle } from '@/utils/auth-page-appearance';
  import { bffAdminAction, fileUploadHeaders } from '@/utils/file-upload';
  import AuthPageSlotEditor from '@/components/auth-page-slot-editor/index.vue';
  import OauthStage from '@/components/oauth-stage/index.vue';
  import AuthPagePreview from './module/AuthPagePreview.vue';
  import AuthPageReadonlyForm from './module/AuthPageReadonlyForm.vue';

  type AuthPageName = 'login' | 'consent' | 'mfa' | 'register' | 'forgotPassword';
  type PageOverride = AuthPageOverride;
  type AppearanceConfigTab = 'brand' | 'tokens' | 'slots' | 'pages';

  const AUTH_PAGE_ASSET_UPLOAD_ACTION = bffAdminAction('/tenant/auth-page-assets');

  /**
   * 资产上传的响应契约：用声明式映射描述「assetId → fileId + 公开访问地址」。
   *
   * 相比原来的 responseAdapter 函数，这里只描述结构差异，不写过程代码；
   * 同一份结构也能直接从 JSON 字段配置下发。
   */
  const assetResponseContract = {
    envelope: 'sparkzxl' as const,
    dataPath: 'result',
    fieldMap: { fileId: 'assetId' },
    fileUrlTemplate: '/public/auth-assets/{fileId}',
  };

  const validateAppearanceAsset = (file: File) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      Message.warning('资产仅支持 PNG、JPEG、WebP，且不能超过 2MB');
      return false;
    }
    return true;
  };

  const lastAssetId = (files: UploadFileModel[]) => {
    const assetId = Number(files[files.length - 1]?.fileId);
    return Number.isFinite(assetId) && assetId > 0 ? assetId : undefined;
  };

  // 前置色板与现有认证页保持一致：首项为门户科技蓝，其后为原有的平台惯用色。
  const presetColors = ['#1f6fd0', '#2563eb', '#1d4ed8', '#0f766e', '#b91c1c', '#7c2d12'];
  // 顶部栏底色预设：深色优先，附带品牌色与浅色档，便于验证文字自动反色。
  // 品牌色取自框架无关契约的 light 档（与 App.vue 同源），不在业务里写死主色：
  // 换品牌色只改 sp-palette.less / theme-override.json，这里自动跟随。
  const lightTokens = resolveTokenValues(mergeTokenContract(defaultTokenContract, themeOverride as TokenOverride), 'light');
  const topBarPresetColors = ['#1d2433', lightTokens['--sp-primary-6'], '#0e2a5c', '#f5f7fa', '#1d2129'];
  const revisionColumns = [
    { title: '版本', dataIndex: 'version', slotName: 'version', width: 110 },
    { title: '发布时间', dataIndex: 'publishedAt', slotName: 'publishedAt', width: 180 },
    { title: 'Schema', dataIndex: 'schemaVersion', width: 100 },
    { title: '操作', slotName: 'actions', width: 90 },
  ];

  function clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
  }

  function mergeDraft(defaults: AuthPageDraft, value: AuthPageDraft): AuthPageDraft {
    const result = clone(defaults);
    result.base.displayName = value.base.displayName || result.base.displayName;
    if (value.base.logoAssetId) result.base.logoAssetId = value.base.logoAssetId;
    else delete result.base.logoAssetId;
    result.base.tokens = { ...result.base.tokens, ...value.base.tokens };
    result.base.layout = {
      variant: value.base.layout.variant || result.base.layout.variant,
      background: { ...result.base.layout.background, ...value.base.layout.background },
    };
    result.base.content = {
      'zh-CN': { ...result.base.content['zh-CN'], ...value.base.content['zh-CN'] },
      'en-US': { ...result.base.content['en-US'], ...value.base.content['en-US'] },
    };
    result.base.slots = clone(value.base.slots || {});
    result.pages = clone(value.pages || {});
    return result;
  }

  function emptyDraft(): AuthPageDraft {
    return {
      schemaVersion: '2026-11',
      base: {
        displayName: 'Apollo Identity',
        tokens: {
          primaryColor: '#2563eb',
          accentColor: '#0f766e',
          surfaceAlpha: 0.93,
          radius: 'MEDIUM',
          density: 'COMFORTABLE',
          typography: 'SYSTEM',
          // 留空 = 顶部栏与底栏同色（平台默认）；填入 #RRGGBB 才覆盖。
          topBarColor: '',
        },
        layout: { variant: 'CENTERED', background: { kind: 'PRESET', preset: 'CALM_BLUE' } },
        content: {
          'zh-CN': {
            'login.title': '统一身份登录',
            'login.description': '使用统一身份继续访问授权应用',
            'footer.copyright': 'Apollo Identity',
          },
          'en-US': {
            'login.title': 'Sign in',
            'login.description': 'Continue with your identity',
            'footer.copyright': 'Apollo Identity',
          },
        },
        slots: {},
      },
      pages: {},
    };
  }

  function createPageOverride(): PageOverride {
    return {
      tokens: { primaryColor: '', accentColor: '' },
      layout: { variant: 'CENTERED', background: { kind: 'PRESET', preset: 'CALM_BLUE' } },
      content: {
        'zh-CN': { 'login.title': '', 'login.description': '' },
        'en-US': { 'login.title': '', 'login.description': '' },
      },
      slots: {},
    };
  }

  const channel = (value: number) => {
    const normalized = value / 255;
    return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  };

  const luminance = (red: number, green: number, blue: number) => 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);

  const contrast = (
    firstRed: number,
    firstGreen: number,
    firstBlue: number,
    secondRed: number,
    secondGreen: number,
    secondBlue: number,
  ) => {
    const first = luminance(firstRed, firstGreen, firstBlue);
    const second = luminance(secondRed, secondGreen, secondBlue);
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
  };

  const colorContrastValid = (color: string) => {
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) return false;
    const red = Number.parseInt(color.slice(1, 3), 16);
    const green = Number.parseInt(color.slice(3, 5), 16);
    const blue = Number.parseInt(color.slice(5, 7), 16);
    return contrast(red, green, blue, 255, 255, 255) >= 4.5;
  };

  const loading = ref(false);
  const saving = ref(false);
  const publishing = ref(false);
  const resetting = ref(false);
  const capability = ref<AuthPageCapability>();
  const form = ref<AuthPageDraft>(emptyDraft());
  const revisions = ref<TenantAuthPageRevision[]>([]);
  const publishedVersion = ref<number | null>(null);
  const portalAsideStripped = ref(false);
  const previewModalVisible = ref(false);
  const previewPage = ref<AuthPageName>('login');
  const readonlyVisible = ref(false);
  const readonlyLoading = ref(false);
  const readonlyPage = ref<AuthPageName>('login');
  const readonlyAppearance = ref<AuthPageAppearance>();
  const selectedPage = ref<AuthPageName>('login');
  const limits = computed(() => capability.value?.limits || {});
  const colorHint = computed(() =>
    colorContrastValid(form.value.base.tokens.primaryColor) ? '仅支持 #RRGGBB，白色文本对比度不低于 4.5:1' : '主色不满足对比度要求',
  );
  const accentColorHint = computed(() =>
    colorContrastValid(String(form.value.base.tokens.accentColor))
      ? '仅支持 #RRGGBB，白色文本对比度不低于 4.5:1'
      : '强调色不满足对比度要求',
  );
  const layoutLabels: Record<AuthPageDraft['base']['layout']['variant'], string> = {
    CENTERED: '居中',
    SPLIT: '分栏',
    MINIMAL: '极简',
    COMPACT: '紧凑',
    SHOWCASE: '展示',
    PORTAL_FORM: '门户表单',
  };
  const backgroundLabels: Record<AuthPageDraft['base']['layout']['background']['preset'], string> = {
    CALM_BLUE: '静谧蓝',
    AURORA: '晨光',
    GRAPHITE: '石墨',
    SUNRISE: '日出',
    MIDNIGHT: '午夜',
    PORTAL_BLUE: '门户蓝',
  };
  const layoutOptions = computed(() =>
    (capability.value?.layouts || Object.keys(layoutLabels)).map((value) => ({
      label: layoutLabels[value as AuthPageDraft['base']['layout']['variant']] || value,
      value,
    })),
  );
  const backgroundOptions = computed(() =>
    (capability.value?.backgrounds || Object.keys(backgroundLabels)).map((value) => ({
      label: backgroundLabels[value as AuthPageDraft['base']['layout']['background']['preset']] || value,
      value,
    })),
  );
  const pageOptions: Array<{ label: string; value: AuthPageName }> = [
    { label: '登录页', value: 'login' },
    { label: '授权确认页', value: 'consent' },
    { label: 'MFA 页', value: 'mfa' },
    { label: '注册页', value: 'register' },
    { label: '忘记密码页', value: 'forgotPassword' },
  ];
  const activeConfigTab = ref<AppearanceConfigTab>('brand');
  const configTabs: Array<{ key: AppearanceConfigTab; label: string }> = [
    { key: 'brand', label: '品牌信息' },
    { key: 'tokens', label: '视觉样式' },
    { key: 'slots', label: '基础槽位' },
    { key: 'pages', label: '页面覆盖' },
  ];
  const previewPageLabel = computed(() => pageOptions.find((item) => item.value === previewPage.value)?.label || '登录页');
  const pageOverride = computed(() => form.value.pages?.[selectedPage.value]);
  const basePortalLayout = computed(() => form.value.base.layout.variant === 'PORTAL_FORM');
  const baseDisabledSlots = computed(() => (basePortalLayout.value ? ['aside'] : []));
  const pagePortalLayout = computed(() => {
    const override = pageOverride.value;
    if (!override) return basePortalLayout.value;
    return (override.layout?.variant || form.value.base.layout.variant) === 'PORTAL_FORM';
  });
  const pageDisabledSlots = computed(() => (pagePortalLayout.value ? ['aside'] : []));
  const previewBackgroundClass = computed(() => `preview-${form.value.base.layout.background.preset.toLowerCase().replace('_', '-')}`);
  const previewStyle = computed(() => {
    const { background } = form.value.base.layout;
    return {
      ...buildAuthPageStyle({
        displayName: form.value.base.displayName,
        title: form.value.base.content['zh-CN']['login.title'],
        description: form.value.base.content['zh-CN']['login.description'],
        primaryColor: form.value.base.tokens.primaryColor,
        accentColor: String(form.value.base.tokens.accentColor),
        surfaceAlpha: Number(form.value.base.tokens.surfaceAlpha),
        radius: form.value.base.tokens.radius,
        density: form.value.base.tokens.density,
        typography: form.value.base.tokens.typography,
        topBarColor: String(form.value.base.tokens.topBarColor ?? ''),
        layout: form.value.base.layout.variant,
        background: background.preset,
      }),
      // 与公开页一致：受控背景资产覆盖预设渐变。
      ...(background.kind === 'ASSET' && background.assetId
        ? {
            backgroundImage: `url(/public/auth-assets/${background.assetId})`,
            backgroundPosition: 'center',
            backgroundSize: 'cover',
          }
        : {}),
    };
  });

  const load = async () => {
    loading.value = true;
    try {
      const [loadedCapability, profile, loadedRevisions] = await Promise.all([
        getAuthPageCapabilities(),
        getTenantAuthPageProfile(),
        getTenantAuthPageRevisions(),
      ]);
      capability.value = loadedCapability;
      form.value = clone(loadedCapability.defaults);
      if (profile.draft) {
        form.value = mergeDraft(loadedCapability.defaults, profile.draft);
      }
      revisions.value = loadedRevisions;
      publishedVersion.value = profile.publishedVersion ?? null;
    } catch {
      Message.error('加载认证页品牌配置失败');
    } finally {
      loading.value = false;
    }
  };

  const validateDraft = () => {
    const { base } = form.value;
    if (!base.displayName.trim() || !base.content['zh-CN']['login.title'].trim() || !base.content['zh-CN']['login.description'].trim()) {
      Message.warning('请完整填写品牌信息');
      return false;
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(base.tokens.primaryColor) || !colorContrastValid(base.tokens.primaryColor)) {
      Message.warning('主色必须是 #RRGGBB，且与白色文本对比度不低于 4.5:1');
      return false;
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(String(base.tokens.accentColor)) || !colorContrastValid(String(base.tokens.accentColor))) {
      Message.warning('强调色必须是 #RRGGBB，且与白色文本对比度不低于 4.5:1');
      return false;
    }
    if (base.layout.background.kind === 'ASSET' && !base.layout.background.assetId) {
      Message.warning('请上传并选择背景资产');
      return false;
    }
    return true;
  };

  const setToken = (key: string, value: unknown) => {
    form.value.base.tokens[key] = typeof value === 'number' ? value : String(value);
  };

  /**
   * ColorPicker 已由 value-format 输出 hex；这里仍做正则收口，避免旧草稿或异常值绕过品牌色契约。
   */
  const setHexToken = (key: string, value: unknown) => {
    if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)) setToken(key, value);
  };

  const setPageOverrideEnabled = (page: AuthPageName, value: unknown) => {
    const pages = { ...(form.value.pages || {}) };
    if (value) pages[page] = createPageOverride();
    else delete pages[page];
    form.value.pages = pages;
  };

  /**
   * 三类资产上传共用的事件接入：成功回调各自不同，失败文案统一。
   *
   * 组件侧 `notify="success"`——成功文案（"保存草稿后生效"）由组件给，
   * 失败文案由本页给，避免两边各弹一次。
   */
  const createAssetUploadHandler = (onUploaded: (files: UploadFileModel[]) => void) =>
    useEventHandle<UploadEventMap>({
      'upload:success': (payload) => onUploaded(payload.models),
      'upload:error': (payload) => {
        Message.error(payload.message || '资产上传失败');
      },
    });

  const handleLogoUploaded = (files: UploadFileModel[]) => {
    const assetId = lastAssetId(files);
    if (!assetId) {
      Message.error('Logo 上传响应缺少 assetId');
      return;
    }
    form.value.base.logoAssetId = assetId;
  };

  const handleBackgroundUploaded = (files: UploadFileModel[]) => {
    const assetId = lastAssetId(files);
    if (!assetId) {
      Message.error('背景上传响应缺少 assetId');
      return;
    }
    form.value.base.layout.background.kind = 'ASSET';
    form.value.base.layout.background.assetId = assetId;
  };

  const handlePageBackgroundUploaded = (files: UploadFileModel[]) => {
    const assetId = lastAssetId(files);
    if (!assetId) {
      Message.error('页面背景上传响应缺少 assetId');
      return;
    }
    const pages = { ...(form.value.pages || {}) };
    const override = pages[selectedPage.value] || createPageOverride();
    override.layout = override.layout || {
      variant: form.value.base.layout.variant,
      background: { ...form.value.base.layout.background },
    };
    override.layout.background.kind = 'ASSET';
    override.layout.background.assetId = assetId;
    pages[selectedPage.value] = override;
    form.value.pages = pages;
  };

  const handleLogoUploadEvent = createAssetUploadHandler(handleLogoUploaded);
  const handleBackgroundUploadEvent = createAssetUploadHandler(handleBackgroundUploaded);
  const handlePageBackgroundUploadEvent = createAssetUploadHandler(handlePageBackgroundUploaded);

  const pageOverrideTabs = computed(() => pageOptions.map((item) => ({ key: item.value, label: item.label })));

  const sanitizePayload = (): AuthPageDraft => {
    const payload = clone(form.value);
    let strippedPortalAside = false;
    // 顶部栏颜色留空 = 不覆盖，公开页回落到与底栏同色的默认值。
    if (!payload.base.tokens?.topBarColor) delete payload.base.tokens?.topBarColor;
    if (payload.base.layout.variant === 'PORTAL_FORM' && payload.base.slots?.aside?.length) {
      delete payload.base.slots.aside;
      strippedPortalAside = true;
    }
    const pages: NonNullable<AuthPageDraft['pages']> = {};
    Object.entries(payload.pages || {}).forEach(([page, override]) => {
      if (!override) return;
      const clean: PageOverride = {};
      if (override.tokens && Object.values(override.tokens).some(Boolean)) clean.tokens = override.tokens;
      if (override.layout) clean.layout = override.layout;
      if (override.content) {
        const content: Record<string, Record<string, string>> = Object.fromEntries(
          Object.entries(override.content).map(([language, messages]) => [
            language,
            Object.fromEntries(Object.entries(messages || {}).filter(([, value]) => Boolean(value))),
          ]),
        );
        if (Object.values(content).some((messages) => Object.keys(messages).length > 0)) clean.content = content;
      }
      if (override.slots) {
        if ((override.layout?.variant || payload.base.layout.variant) === 'PORTAL_FORM' && override.slots.aside?.length) {
          delete override.slots.aside;
          strippedPortalAside = true;
        }
        clean.slots = Object.fromEntries(
          Object.entries(override.slots)
            .map(([slot, items]) => [slot, items.filter((item) => item.component && item.variant)])
            .filter(([, items]) => (items as AuthPageSlotItem[]).length > 0),
        );
      }
      pages[page] = clean;
    });
    payload.pages = pages;
    portalAsideStripped.value = strippedPortalAside;
    return payload;
  };

  const persistDraft = async () => {
    if (!validateDraft()) return false;
    saving.value = true;
    portalAsideStripped.value = false;
    try {
      const result = await saveTenantAuthPageDraft(sanitizePayload());
      form.value = mergeDraft(capability.value?.defaults || emptyDraft(), result.draft);
      publishedVersion.value = result.publishedVersion ?? null;
      Message.success('草稿已保存');
      if (portalAsideStripped.value) {
        Message.warning('门户表单布局没有侧栏区域，已移除侧栏组件');
      }
      return true;
    } catch {
      Message.error('草稿保存失败');
      return false;
    } finally {
      saving.value = false;
    }
  };

  const saveDraft = async () => {
    await persistDraft();
  };

  const publishDraft = async () => {
    const saved = await persistDraft();
    if (!saved) return;
    publishing.value = true;
    try {
      const revision = await publishTenantAuthPage();
      Message.success(`已发布 v${revision.version}，公开认证页最迟 10 分钟生效`);
      await load();
    } catch {
      Message.error('发布失败');
    } finally {
      publishing.value = false;
    }
  };

  const rollback = async (version: number) => {
    try {
      const result = await rollbackTenantAuthPage(version);
      publishedVersion.value = result.publishedVersion ?? version;
      Message.success(`已回滚到 v${version}，公开认证页最迟 10 分钟生效`);
      await getTenantAuthPageRevisions().then((items) => {
        revisions.value = items;
      });
    } catch {
      Message.error('回滚失败');
    }
  };

  const resetProfile = async () => {
    resetting.value = true;
    try {
      const revision = await resetTenantAuthPage();
      Message.success(`已重置并发布 v${revision.version}，公开认证页最迟 10 分钟生效`);
      await load();
    } catch {
      Message.error('重置发布失败');
    } finally {
      resetting.value = false;
    }
  };

  /** 拉取指定页面的只读投影（后端按已保存草稿解析，含页面级覆盖与资产地址）。 */
  const loadReadonlyPreview = async () => {
    readonlyLoading.value = true;
    try {
      readonlyAppearance.value = await previewTenantAuthPage(readonlyPage.value);
    } catch {
      readonlyAppearance.value = undefined;
      Message.error('只读预览加载失败');
    } finally {
      readonlyLoading.value = false;
    }
  };

  /** 全屏只读预览：先落草稿，再在弹窗内按页面切换预览，不再跳转路由。 */
  const openReadonlyPreview = async () => {
    const saved = await persistDraft();
    if (!saved) return;
    readonlyPage.value = selectedPage.value;
    readonlyAppearance.value = undefined;
    readonlyVisible.value = true;
    await loadReadonlyPreview();
  };

  const formatTime = (value?: string) => (value ? value.replace('T', ' ').slice(0, 19) : '-');

  onMounted(load);
</script>

<style scoped lang="less">
  .auth-page-appearance {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: auto;
    width: 100%;
    padding: 4px 0 8px;
    flex-direction: column;
  }

  .boundary-alert {
    margin-bottom: 18px;
  }

  // 操作区固定在页面右上，避免长表单场景下要滚到底部才能保存/发布。
  .appearance-toolbar {
    position: sticky;
    top: 0;
    z-index: 1;
    background: var(--sp-color-surface-container);
    z-index: 5;
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    margin-bottom: 16px;
    border: 1px solid var(--sp-color-fill-selected);
    border-radius: 8px;
    background: var(--sp-color-surface-container);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  }

  .toolbar-status {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  .toolbar-hint {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .workspace {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(380px, 0.95fr);
    gap: 16px;
    align-items: start;
  }

  .editor-surface,
  .preview-surface,
  .revision-surface {
    padding: 20px;
    border: 1px solid var(--sp-color-fill-selected);
    border-radius: 8px;
    background: var(--sp-color-surface-container);
  }

  .editor-surface {
    display: block;
    min-width: 0;
    width: 100%;
  }

  .appearance-form {
    width: 100%;
  }

  .appearance-form--grid {
    .form-section {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0 16px;
      border-bottom: 0;
      padding-bottom: 0;
    }

    .form-section h3,
    .form-item--full {
      grid-column: 1 / -1;
    }
  }

  .pages-section {
    .section-head,
    .ant-checkbox-wrapper,
    .override-collapse {
      grid-column: 1 / -1;
    }
  }

  .form-section {
    display: grid;
    gap: 4px;
    padding-bottom: 22px;
    border-bottom: 1px solid var(--sp-color-fill-selected);
  }

  .form-section + .form-section {
    padding-top: 22px;
    margin-top: 2px;
  }

  .form-section h3 {
    margin: 0 0 18px;
    color: var(--sp-color-text-primary);
    font-size: 16px;
  }

  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;

    h3 {
      margin: 0;
    }
  }

  .page-select {
    width: 160px;
  }

  .override-collapse {
    margin-top: 10px;
  }

  .override-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 16px;
  }

  .asset-editor {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
  }

  .asset-preview {
    border: 1px solid var(--sp-color-fill-selected);
    border-radius: 4px;
    object-fit: cover;

    &.logo {
      width: 48px;
      height: 48px;
    }

    &.background {
      width: 132px;
      height: 72px;
    }
  }

  .color-editor {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
  }

  .color-swatch {
    width: 28px;
    height: 28px;
    flex: none;
    padding: 0;
    border: 2px solid var(--sp-color-surface-container);
    border-radius: 50%;
    box-shadow: 0 0 0 1px var(--sp-color-border-default);
    cursor: pointer;

    &.active {
      box-shadow: 0 0 0 2px var(--sp-color-text-primary);
    }
  }

  .color-picker {
    max-width: 112px;
  }

  .side-column {
    display: grid;
    min-width: 0;
    gap: 16px;
  }

  .preview-surface,
  .revision-surface {
    min-width: 0;
  }

  .side-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 14px;
  }

  .side-head h3 {
    margin: 0;
    color: var(--sp-color-text-primary);
    font-size: 16px;
  }

  .preview-thumb {
    position: relative;
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    cursor: zoom-in;
  }

  .preview-thumb-mask {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    color: #ffffff;
    font-size: 12px;
    background: rgba(0, 0, 0, 0.3);
    border-radius: 6px;
    opacity: 0;
    transition: opacity 0.2s ease;
  }

  .preview-thumb:hover .preview-thumb-mask,
  .preview-thumb:focus-visible .preview-thumb-mask {
    opacity: 1;
  }

  .preview-page-switch {
    margin-bottom: 16px;
  }

  .readonly-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
    padding: 0 20px 12px;
  }

  // 预览画布：用灰底 + 描边把「渲染范围」从白色弹窗里区分出来。
  .preview-canvas,
  .readonly-canvas {
    padding: 16px;
    border-radius: 10px;
    background: var(--sp-color-fill-selected);
  }

  .preview-canvas-caption {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 12px;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
  }

  .preview-canvas-caption::before {
    width: 3px;
    height: 12px;
    background: rgb(var(--sp-primary-rgb-6));
    border-radius: 2px;
    content: '';
  }

  .readonly-surface {
    display: block;
    width: 100%;
    min-height: 0;
    flex: 1;
    overflow: hidden;
    border: 1px solid var(--sp-color-border-strong);
    border-radius: 8px;
    background: var(--sp-color-surface-container);
  }

  // antdv-next Modal 没有 fullscreen prop；必须用受控宽度 + wrapper 布局实现真正的全屏预览。
  :global(.tenant-appearance-readonly-modal) {
    padding-bottom: 0;
  }

  :global(.tenant-appearance-readonly-modal .ant-modal) {
    top: 0;
    max-width: 100vw;
    padding-bottom: 0;
  }

  :global(.tenant-appearance-readonly-modal .ant-modal-content) {
    display: flex;
    height: 100dvh;
    flex-direction: column;
    border-radius: 0;
  }

  :global(.tenant-appearance-readonly-modal .ant-modal-body) {
    min-height: 0;
    flex: 1;
    overflow: auto;
  }

  .readonly-canvas {
    display: flex;
    height: 100%;
    box-sizing: border-box;
    flex-direction: column;
  }

  @media (max-width: 1100px) {
    .workspace {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 640px) {
    .appearance-form--grid .form-section,
    .override-grid {
      grid-template-columns: minmax(0, 1fr);
    }

    .appearance-toolbar {
      align-items: stretch;
      flex-direction: column;
    }

    .color-editor {
      align-items: flex-start;
      flex-direction: column;
    }

    .color-swatch {
      width: 34px;
      height: 34px;
    }

    .editor-surface,
    .preview-surface,
    .revision-surface {
      padding: 16px;
    }
  }
</style>

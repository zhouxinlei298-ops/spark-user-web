<script setup lang="ts">
  import { computed } from 'vue';
  import UiIcon from './UiIcon.vue';
  import {
    APP_ROWS,
    AUDIT_ROWS,
    AUTH_BENEFITS,
    CLIENT_FIELDS,
    FLOW_NODES,
    FLOW_ROWS,
    RESOURCE_FIELDS,
    SAMPLE_ACCOUNT,
    SAMPLE_APP,
    SCOPES,
    SIDE_NAV,
    SOCIAL_PROVIDERS,
    SSO_FIELDS,
    SSO_RULE,
    TABLE_VIEWS,
    type TableCell,
    VIEW_META,
    type SignInMethod,
    type WindowView,
  } from './window-data';

  /**
   * 页面上唯一的产品视觉：一个应用窗口，按 view 切换内容。
   * 窗口是一张「图」——里面没有可聚焦的控件，读屏读 aria-label 的文字等价；
   * 需要操作时，控件放在窗口外面（见各板块）。
   */
  const props = defineProps<{
    view: WindowView;
    /** 登录页的主登录方式，只在 view 为 signin 时生效 */
    method?: SignInMethod;
    /** 只留卡片：开场组装里的两个「部件」用 */
    bare?: boolean;
  }>();

  const meta = computed(() => VIEW_META[props.view]);
  const passkeyFirst = computed(() => props.method === 'passkey');

  /** 面包屑右侧的搜索提示，用真实页面的查询字段名或占位提示。 */
  const searchHints: Partial<Record<WindowView, string>> = {
    apps: '应用名称',
    flow: '搜索流程类型 / Flow Key',
  };
  const searchHint = computed(() => searchHints[props.view] ?? '');
  const primaryAction = computed(() => (props.view === 'apps' ? '新建应用' : ''));

  /** 通用表格视图（用户列表、供应商目录、租户管理、事件 Outbox）及其列模板：宽窄两套，窄窗口收起次要列。 */
  const tableView = computed(() => TABLE_VIEWS[props.view]);
  const templates = computed(() => {
    const table = tableView.value;
    if (!table) return { wide: '', narrow: '' };
    const widthOf = (_column: { narrow?: boolean }, index: number) => (index === 0 ? 'minmax(0, 2fr)' : 'minmax(0, 1.2fr)');
    const wide = table.columns.map(widthOf);
    const narrow = table.columns.map((column, index) => (column.narrow ? '' : widthOf(column, index))).filter(Boolean);
    return { wide: wide.join(' '), narrow: narrow.join(' ') };
  });
  const isText = (cell: TableCell): cell is string => typeof cell === 'string';
</script>

<template>
  <figure
    class="ui ui-panel aw"
    :class="[`aw--${meta.layout}`, { 'aw--bare': bare, 'aw--passkey': passkeyFirst }]"
    :data-view="view"
    role="img"
    :aria-label="meta.alt"
  >
    <div class="aw__all" aria-hidden="true">
      <div class="aw__bar">
        <span class="ui-dots"><i></i><i></i><i></i></span>
        <span class="aw__brand">
          <img class="aw__logo" src="/landing/spark-logo.svg" alt="" width="16" height="17" />
          <b>Spark 统一认证管理平台</b>
        </span>
        <span class="ui-spacer"></span>
        <span class="ui-chip ui-chip--plain">示例</span>
      </div>

      <!-- 认证交互页：登录、安全验证、确认授权、认证异常 -->
      <div v-if="meta.layout === 'auth'" class="aw__auth">
        <div v-if="!bare" class="aw__pitch">
          <p class="aw__pitch-kicker"><UiIcon name="shield-check" />安全连接</p>
          <h3 class="aw__pitch-title">统一身份认证平台</h3>
          <ul class="aw__pitch-list">
            <li v-for="item in AUTH_BENEFITS" :key="item.title"
              ><b>{{ item.title }}</b
              ><span>{{ item.desc }}</span></li
            >
          </ul>
        </div>

        <div class="aw__card">
          <div v-if="view === 'signin'" class="awv">
            <div class="awc__head">
              <h4>欢迎回来</h4>
              <p>登录以继续访问 {{ SAMPLE_APP }}</p>
            </div>
            <div class="awc__app">
              <span class="awc__label">正在访问</span>
              <span class="awc__app-box">
                <UiIcon name="grid" />{{ SAMPLE_APP }}
                <span class="awc__safe"><i></i>安全</span>
              </span>
            </div>
            <span v-if="passkeyFirst" class="ui-btn awc__passkey"><UiIcon name="fingerprint-pattern" />使用 Passkey 登录</span>
            <div class="awc__field">
              <span class="awc__label">账号</span>
              <span class="awc__input is-focus"><UiIcon name="user" />{{ SAMPLE_ACCOUNT }}<i class="awc__caret"></i></span>
            </div>
            <div class="awc__field">
              <span class="awc__label">密码</span>
              <span class="awc__input"><UiIcon name="lock" />••••••••••</span>
            </div>
            <span class="awc__check"><i class="awc__box awc__box--on"></i>记住我</span>
            <span class="ui-btn awc__submit">登录</span>
            <span class="awc__links"><span>注册账号</span><span>忘记密码</span></span>
            <div class="awc__alt">
              <span class="awc__alt-title">其他登录方式</span>
              <div class="awc__alt-row">
                <span v-if="!passkeyFirst" class="ui-btn ui-btn--ghost"><UiIcon name="fingerprint-pattern" />Passkey 登录</span>
                <span v-for="provider in SOCIAL_PROVIDERS" :key="provider.name" class="ui-btn ui-btn--ghost">
                  <img class="ui-brand awc__brand" :src="provider.icon" alt="" width="16" height="16" />{{ provider.name }}
                </span>
              </div>
            </div>
          </div>

          <div v-else-if="view === 'mfa'" class="awv">
            <div class="awc__head">
              <h4>安全验证</h4>
              <p>敏感操作二次验证</p>
            </div>
            <div class="awc__tabs"><span class="is-on">认证器</span><span>短信验证码</span><span>Passkey</span></div>
            <p class="awc__tip">请输入认证器中的 6 位动态口令</p>
            <div class="awc__otp"><b>4</b><b>2</b><b>7</b><b>9</b><i></i><i></i></div>
            <p class="awc__error"><UiIcon name="triangle-alert" />验证码错误，剩余 2 次尝试机会</p>
            <div class="awc__meta">
              <span><UiIcon name="clock" />挑战剩余 47 秒</span>
              <span>29s 后可重新发送</span>
            </div>
            <div class="awc__actions"><span class="ui-btn ui-btn--ghost">取消</span><span class="ui-btn awc__submit">确认验证</span></div>
          </div>

          <div v-else-if="view === 'consent'" class="awv">
            <div class="awc__app-row">
              <span class="awc__app-logo"><UiIcon name="grid" /></span>
              <div
                ><span class="awc__label">应用正在请求访问</span><h4>{{ SAMPLE_APP }}</h4></div
              >
            </div>
            <h4 class="awc__question">允许此应用访问你的账户？</h4>
            <p class="awc__tip">授权后，该应用将按照以下范围访问你的 Spark 账户。</p>
            <span class="awc__session"><UiIcon name="user" />当前已登录会话 · {{ SAMPLE_ACCOUNT }}<UiIcon name="check" /></span>
            <div class="awc__scope-head"><span>该应用将获得以下权限</span><small>5 分钟内有效</small></div>
            <ul class="awc__scopes">
              <li v-for="scope in SCOPES" :key="scope.code"
                ><UiIcon name="check" /><div
                  ><b>{{ scope.code }}</b
                  ><span>{{ scope.desc }}</span></div
                ></li
              >
            </ul>
            <p class="awc__tip awc__tip--row"><UiIcon name="info" />你可以随时在安全设置中撤销此应用的授权。</p>
            <div class="awc__actions"><span class="ui-btn ui-btn--ghost">取消</span><span class="ui-btn awc__submit">同意并授权</span></div>
          </div>

          <div v-else class="awv awv--center">
            <span class="awc__alert"><UiIcon name="triangle-alert" /></span>
            <h4>登录尝试次数过多</h4>
            <p class="awc__tip">为保护账号已临时限制登录，请稍后重试。</p>
            <span class="ui-btn awc__submit awc__submit--wide">返回应用</span>
            <ul class="awc__hints">
              <li>请等待锁定时间结束后重新登录</li>
              <li>如确认账号异常，请联系所属租户管理员</li>
            </ul>
            <span class="awc__code">account_locked</span>
          </div>
        </div>
      </div>
      <p v-if="meta.layout === 'auth'" class="aw__foot">安全传输 · 审计留痕</p>

      <!-- 管理控制台：应用列表、应用详情、认证流程配置、安全审计、SSO 会话策略 -->
      <div v-else class="aw__body">
        <nav class="aw__side">
          <span v-for="item in SIDE_NAV" :key="item.label" class="aw__nav" :class="{ 'is-on': item.label === meta.nav }">
            <UiIcon :name="item.icon" />{{ item.label }}
          </span>
        </nav>
        <div class="aw__main">
          <div class="aw__crumb">
            <span>{{ meta.group }}</span
            ><i>/</i><b>{{ meta.page }}</b>
            <span class="ui-spacer"></span>
            <span v-if="searchHint" class="aw__search"><UiIcon name="search" />{{ searchHint }}</span>
            <span v-if="primaryAction" class="ui-btn ui-btn--sm">{{ primaryAction }}</span>
          </div>

          <div class="aw__view">
            <div v-if="view === 'apps'" class="awv">
              <div class="awt">
                <div class="awt__row awt__head awt--4"
                  ><span>应用名称</span><span class="awt--md">应用类型</span><span class="awt--md">应用ID</span><span>状态</span></div
                >
                <div v-for="(row, index) in APP_ROWS" :key="row.id" class="awt__row awt--4" :class="{ 'is-sel': index === 0 }">
                  <span class="awt__name">{{ row.name }}</span>
                  <span class="awt--md">{{ row.type }}</span>
                  <span class="awt--md aw-mono">{{ row.id }}</span>
                  <span class="aw-st" :class="row.on ? 'aw-st--on' : 'aw-st--off'">{{ row.on ? '启用' : '停用' }}</span>
                </div>
              </div>
              <div class="aw-detail">
                <UiIcon name="key-round" /><b>{{ SAMPLE_APP }}</b
                ><span>启用 PKCE</span>
                <span class="aw-mono">https://report.example.com/callback</span>
              </div>
            </div>

            <div v-else-if="view === 'client'" class="awv">
              <div class="aw-kv aw-kv--pair">
                <div class="aw-kv__col">
                  <div class="aw-kv__title">OIDC 客户端配置</div>
                  <div v-for="field in CLIENT_FIELDS" :key="field.label" class="aw-kv__row">
                    <span>{{ field.label }}</span>
                    <i v-if="typeof field.on === 'boolean'" class="aw-tg" :class="{ 'aw-tg--on': field.on }"></i>
                    <b v-else class="aw-mono">{{ field.value }}</b>
                  </div>
                </div>
                <div class="aw-kv__col">
                  <div class="aw-kv__title">协议配置</div>
                  <div v-for="field in RESOURCE_FIELDS" :key="field.label" class="aw-kv__row">
                    <span>{{ field.label }}</span>
                    <b v-if="field.value" class="aw-mono">{{ field.value }}</b>
                    <b v-else class="aw-ph">{{ field.hint }}</b>
                  </div>
                </div>
              </div>
            </div>

            <div v-else-if="view === 'flow'" class="awv">
              <div class="awt">
                <div class="awt__row awt__head awt--4"
                  ><span>Flow 类型</span><span class="awt--md">生效 Key</span><span class="awt--md">配置模式</span><span>草稿</span></div
                >
                <div v-for="row in FLOW_ROWS" :key="row.key" class="awt__row awt--4" :class="{ 'is-sel': row.draft }">
                  <span class="awt__name">{{ row.type }}</span>
                  <span class="aw-mono awt--md">{{ row.key }}</span>
                  <span class="awt--md">{{ row.mode }}</span>
                  <span class="ui-chip" :class="{ 'ui-chip--accent': row.draft }">{{ row.draft ? '有草稿' : '—' }}</span>
                </div>
              </div>
              <ol class="aw-flow">
                <li v-for="node in FLOW_NODES" :key="node.name" class="aw-node" :class="{ 'is-gate': node.gate }"
                  ><b>{{ node.name }}</b
                  ><span>{{ node.note }}</span></li
                >
              </ol>
            </div>

            <div v-else-if="view === 'audit'" class="awv">
              <div class="awt">
                <div class="awt__row awt__head awt--6"
                  ><span>发生时间</span><span>事件类型</span><span class="awt--md">应用</span><span>结果</span
                  ><span class="awt--md">错误码</span><span class="awt--lg">授权类型</span></div
                >
                <div v-for="row in AUDIT_ROWS" :key="row.time" class="awt__row awt--6" :class="{ 'is-sel': row.focus }">
                  <span class="aw-mono">{{ row.time }}</span>
                  <span class="awt__name">{{ row.event }}</span>
                  <span class="awt--md">{{ row.app }}</span>
                  <span class="aw-st" :class="row.ok ? 'aw-st--on' : 'aw-st--fail'">{{ row.ok ? '成功' : '失败' }}</span>
                  <span class="awt--md aw-mono">{{ row.code || '—' }}</span>
                  <span class="awt--lg">{{ row.grant }}</span>
                </div>
              </div>
            </div>

            <div v-else-if="tableView" class="awv">
              <div class="awt awt--dyn" :style="{ '--tpl-wide': templates.wide, '--tpl-narrow': templates.narrow }">
                <div class="awt__row awt__head">
                  <span v-for="column in tableView.columns" :key="column.label" :class="{ 'awt--md': column.narrow }">{{
                    column.label
                  }}</span>
                </div>
                <div
                  v-for="(row, rowIndex) in tableView.rows"
                  :key="rowIndex"
                  class="awt__row"
                  :class="{ 'is-sel': rowIndex === tableView.selected }"
                >
                  <template v-for="(cell, cellIndex) in row" :key="cellIndex">
                    <span v-if="isText(cell)" :class="{ 'awt--md': tableView.columns[cellIndex]?.narrow }">{{ cell }}</span>
                    <span
                      v-else-if="cell.status"
                      class="aw-st"
                      :class="[cell.status === 'on' ? 'aw-st--on' : 'aw-st--off', { 'awt--md': tableView.columns[cellIndex]?.narrow }]"
                      >{{ cell.text }}</span
                    >
                    <span v-else-if="cell.chip" class="ui-chip" :class="{ 'ui-chip--accent': cell.chipOn }">{{ cell.text }}</span>
                    <span v-else :class="{ 'awt__name': cell.name, 'aw-mono': cell.mono, 'awt--md': tableView.columns[cellIndex]?.narrow }">
                      <img v-if="cell.logo" class="ui-brand awc__brand" :src="cell.logo" alt="" width="16" height="16" />{{ cell.text }}
                    </span>
                  </template>
                </div>
              </div>
              <div v-if="tableView.detail?.length" class="aw-detail">
                <UiIcon name="key-round" />
                <b>{{ tableView.detail[0] }}</b>
                <span v-for="part in tableView.detail.slice(1)" :key="part">{{ part }}</span>
              </div>
            </div>

            <div v-else class="awv">
              <div class="aw-kv">
                <div class="aw-kv__title">SSO 会话策略</div>
                <div v-for="field in SSO_FIELDS" :key="field.label" class="aw-kv__row">
                  <span>{{ field.label }}</span>
                  <i v-if="typeof field.on === 'boolean'" class="aw-tg" :class="{ 'aw-tg--on': field.on }"></i>
                  <b v-else class="aw-mono">{{ field.value }}</b>
                </div>
                <p class="aw-help"><UiIcon name="info" />{{ SSO_RULE }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </figure>
</template>

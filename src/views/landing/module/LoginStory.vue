<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
  import AppWindow from './AppWindow.vue';
  import UiIcon from './UiIcon.vue';
  import type { SignInMethod, WindowView } from './window-data';
  import { beatOf, useScrollProgress } from './use-stage';

  /** 一次登录经过的四步，每步对应窗口的一个视图。 */
  const STEPS: Readonly<{ view: WindowView; title: string; text: string }[]> = [
    {
      view: 'signin',
      title: '登录',
      text: '账号密码、Passkey 或社交身份源。不论用哪一种，「正在访问」一栏始终写着要登录的应用。',
    },
    {
      view: 'mfa',
      title: '安全验证',
      text: '需要二次验证时，用户输入认证器口令、短信验证码，或者用 Passkey。挑战有倒计时，尝试次数也有限。',
    },
    {
      view: 'consent',
      title: '确认授权',
      text: '用户看清是哪个应用、要哪些权限、多久内有效，再点「同意并授权」。',
    },
    {
      view: 'flow',
      title: '流程编排',
      text: '这几步不是写死的。在「认证流程配置」里，每个租户可以选择继承平台默认，或者自定义登录要经过哪些节点。',
    },
  ];

  // 固定舞台：宽屏上窗口钉在原位，每滚动半屏换一步；其余环境每一步各带一个窗口，纵向排列。
  const track = ref<HTMLElement | null>(null);
  /** 固定舞台每一步占多少滚动距离（与 sections.css 里 .lp-stages.is-pinned 的轨道高度保持一致）。 */
  const BEAT = 0.5;
  const { progress, pinnable } = useScrollProgress(track, () => STEPS.length * BEAT * window.innerHeight);
  const stepIndex = computed(() => beatOf(progress.value, STEPS.length));
  const current = computed(() => STEPS[stepIndex.value] ?? STEPS[0]);

  /** 功能全景：七组，每一项都是管理控制台里的一个页面、菜单或配置项。 */
  const MATRIX: Readonly<{ name: string; items: readonly string[] }[]> = [
    {
      name: '统一登录',
      items: ['登录', '注册', '找回密码', '确认授权', '安全验证', '单点登录（SSO 会话策略）'],
    },
    {
      name: '协议与令牌',
      items: ['OAuth 2.0 / 2.1 授权服务器', 'OpenID Connect 提供方', '授权码 + PKCE', '令牌签发与刷新', 'Scope 目录', 'API 资源目录'],
    },
    {
      name: '身份源与验证',
      items: [
        '账号密码',
        '社交身份源：供应商目录、租户社交配置、标准社交绑定',
        'Passkey：Passkey RP 配置',
        '多因素认证：认证器、短信验证码、Passkey',
        '风险密码',
      ],
    },
    {
      name: '组织与权限',
      items: ['租户管理', '组织类别、组织列表', '用户列表、用户组管理', '职位管理、岗位类别、岗位管理', '角色类别、角色管理', '菜单管理'],
    },
    {
      name: '应用接入',
      items: ['应用列表', 'OIDC 客户端配置', '协议配置：资源 URI、受众', '认证流程配置', '认证页外观', '扩展属性配置'],
    },
    {
      name: '安全与审计',
      items: [
        'IAM 安全审计',
        '登录日志审计',
        '操作日志审计',
        'Flow 解析审计',
        '受保护字段揭示审计',
        '安全审计 Outbox',
        '数据保护配置',
        'IAM 签名密钥',
      ],
    },
    {
      name: '平台与运维',
      items: ['租户初始化模板', '平台默认 Flow、租户 Flow', 'SMTP 邮件配置', '工单管理', '配置漂移体检', '缓存管理', '事件 Outbox'],
    },
  ];

  // 来源：宽屏上窗口钉在原位，滚动到一半时登录页直接切换成授权确认页；其余环境上下排列。
  const sourceTrack = ref<HTMLElement | null>(null);
  const { progress: sourceProgress, pinnable: sourcePinned } = useScrollProgress(sourceTrack, () => window.innerHeight * 0.5);
  /** 前一半滚动显示登录页，后一半直接切换到授权确认页。 */
  const sourceView = computed(() => (sourceProgress.value < 0.5 ? 'signin' : 'consent'));

  // 功能全景：手机上每组是一个可展开的折叠项（默认收起），桌面是普通的标题加列表。
  const NARROW_QUERY = '(max-width: 760px)';
  const narrowMedia = window.matchMedia(NARROW_QUERY);
  const isNarrow = ref(narrowMedia.matches);
  const syncNarrow = () => {
    isNarrow.value = narrowMedia.matches;
  };
  onMounted(() => narrowMedia.addEventListener('change', syncNarrow));
  onBeforeUnmount(() => narrowMedia.removeEventListener('change', syncNarrow));

  // 试用：在标注过的示例里换一种主登录方式（对应登录页的两种真实形态）。
  const STORAGE_KEY = 'spark-landing.signin-method';
  const METHODS: Readonly<{ id: SignInMethod; label: string; icon: string; note: string; changed: string }[]> = [
    {
      id: 'password',
      label: '账号密码',
      icon: 'lock',
      note: '表单在上，Passkey 排在其他登录方式里',
      changed: '现在是账号密码登录：账号和密码的表单在上，Passkey、GitHub、Gitee 排在「其他登录方式」里。',
    },
    {
      id: 'passkey',
      label: 'Passkey 为主',
      icon: 'fingerprint-pattern',
      note: '页面顶部是「使用 Passkey 登录」',
      changed: '现在以 Passkey 为主：登录页顶部是「使用 Passkey 登录」按钮，它不再出现在其他登录方式里。',
    },
  ];

  function readStored(): SignInMethod | null {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      return value === 'passkey' || value === 'password' ? value : null;
    } catch {
      return null;
    }
  }

  const method = ref<SignInMethod>(readStored() ?? 'password');
  const status = computed(() => METHODS.find((item) => item.id === method.value)?.changed ?? '');

  function choose(next: SignInMethod) {
    method.value = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 隐私模式下不可写：这次选择只在当前页面有效
    }
  }
</script>

<template>
  <!-- 来源：宽屏上窗口钉在原位，滚动到一半时登录页直接切换成授权确认页。 -->
  <section
    id="source"
    ref="sourceTrack"
    class="section own lp-source"
    :class="{ 'is-pinned': sourcePinned }"
    data-own="source"
    aria-labelledby="source-h"
  >
    <div class="lp-source__stage">
      <div class="wrap">
        <div class="section-head">
          <p class="lp-sec-tag">01 · 登录请求</p>
          <h2 id="source-h" data-reveal="heading">登录请求，从应用<em class="lp-key">带到平台</em></h2>
        </div>
        <div class="grid">
          <div class="span-8 start-2 lp-source__win"><AppWindow :key="sourceView" :view="sourceView" /></div>
          <p class="span-4 start-2 lp-note">报表中心把用户送到统一登录页，「正在访问」一栏写着应用名。账号和密码只在这里输入一次。</p>
          <p class="span-4 start-7 lp-note">登录之后，授权页告诉用户是哪个应用、要哪些权限，再由用户点「同意并授权」。</p>
        </div>
      </div>
    </div>
  </section>

  <!-- 功能全景：七组，每一项都对应管理控制台里的一个页面或配置。 -->
  <section id="needs" class="section own" data-own="needs" aria-labelledby="needs-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="needs-h" data-reveal="heading"><span class="lp-keep">从登录到运维，</span><em class="lp-key">功能都在这里</em></h2>
        <p class="t-lead">下面每一项，都是管理控制台里的一个页面或一组配置。</p>
      </div>
      <div class="lp-matrix" data-reveal="fade">
        <component :is="isNarrow ? 'details' : 'div'" v-for="group in MATRIX" :key="group.name" class="lp-matrix__group">
          <component :is="isNarrow ? 'summary' : 'h3'" class="lp-matrix__head">
            <span>{{ group.name }}</span>
            <span class="lp-matrix__count">{{ group.items.length }} 项</span>
          </component>
          <ul>
            <li v-for="item in group.items" :key="item">{{ item }}</li>
          </ul>
        </component>
      </div>
    </div>
  </section>

  <!-- 一次登录的四步：宽屏固定窗口换状态，窄屏与减少动效时按步骤平铺。 -->
  <section
    id="login"
    ref="track"
    class="own lp-stages"
    :class="{ 'is-pinned': pinnable }"
    :style="{ '--beats': STEPS.length }"
    data-own="stages"
    aria-labelledby="login-h"
  >
    <div class="lp-stages__stage">
      <div class="lp-stages__wrap">
        <div class="lp-stages__copy">
          <p class="lp-sec-tag">02 · 一次登录</p>
          <h2 id="login-h" class="lp-stages__heading">一次登录，<em class="lp-key">四步</em>走完</h2>
          <ol class="lp-steps">
            <li
              v-for="(step, index) in STEPS"
              :key="step.view"
              class="lp-step"
              :class="{ 'is-on': index === stepIndex, 'is-past': index < stepIndex }"
              :aria-current="index === stepIndex ? 'step' : undefined"
            >
              <div class="lp-step__text">
                <span class="lp-step__num">{{ index + 1 }}</span>
                <h3>{{ step.title }}</h3>
                <p>{{ step.text }}</p>
              </div>
              <div v-if="!pinnable" class="lp-step__win"><AppWindow :view="step.view" /></div>
            </li>
          </ol>
        </div>
        <div v-if="pinnable" class="lp-stages__pin">
          <AppWindow :key="current.view" :view="current.view" />
        </div>
      </div>
    </div>
  </section>

  <!-- 试用：在标注过的示例里做一处安全的改变，控件放在结果下面。 -->
  <section id="trial" class="section own" data-own="trial" aria-labelledby="trial-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="trial-h" data-reveal="heading"><em class="lp-key">换一种</em>主登录方式</h2>
        <p class="t-lead">下面是标注过的示例。选一种方式，看登录页怎么变。这里不会真的登录。</p>
      </div>
      <div class="grid">
        <div class="span-10 start-2 lp-trial__win"><AppWindow view="signin" :method="method" /></div>
        <div class="span-10 start-2">
          <fieldset class="lp-switch">
            <legend class="lp-switch__legend">主登录方式</legend>
            <div class="lp-switch__row">
              <button
                v-for="option in METHODS"
                :key="option.id"
                type="button"
                class="lp-switch__btn"
                :class="{ 'is-on': method === option.id }"
                :aria-pressed="method === option.id"
                @click="choose(option.id)"
              >
                <span class="lp-switch__icon"><UiIcon :name="option.icon" /></span>
                <span class="lp-switch__label">{{ option.label }}</span>
                <span class="lp-switch__note">{{ option.note }}</span>
              </button>
            </div>
          </fieldset>
          <p class="lp-switch__status" role="status">{{ status }}</p>
        </div>
      </div>
    </div>
  </section>

  <!-- 传递：发出去的和收得到的，在同一视线高度；两条说明贴着中缝。 -->
  <section id="transfer" class="section own" data-own="transfer" aria-labelledby="transfer-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="transfer-h" data-reveal="heading">授权码沿登记的<em class="lp-key">回调地址</em><span class="lp-keep">回到应用</span></h2>
        <p class="t-lead">用户同意之后，平台把授权码送到应用的「登录回调地址」。应用再拿授权码换取令牌。</p>
      </div>
      <div class="grid">
        <div class="span-10 start-2"><AppWindow view="client" /></div>
        <div class="span-10 start-2 lp-seam">
          <p class="lp-note lp-note--send">
            <b>发出去</b><br />
            授权码只会送到这里登记过的登录回调地址。
          </p>
          <p class="lp-note lp-note--get">
            <b>收得到</b><br />
            应用拿到的令牌只对登记的资源 URI 有效；受众留空时，等于资源 URI。
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

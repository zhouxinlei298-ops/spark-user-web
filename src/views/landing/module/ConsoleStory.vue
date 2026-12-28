<script setup lang="ts">
  import AppWindow from './AppWindow.vue';

  /** 示例里已经接入的三个应用，只做文字排布。 */
  const APPS: readonly string[] = ['报表中心', '移动办公', '数据网关控制台'];

  /** 「身份与权限」板块的三组卡片：名称是页面名，事实取自对应页面与配置。 */
  const MANAGE: Readonly<{ name: string; lead: string; items: Readonly<{ t: string; d: string }[]> }[]> = [
    {
      name: '组织与权限',
      lead: '用户挂在组织下，角色决定能进哪些菜单。',
      items: [
        { t: '用户与组织', d: '用户列表、用户组、组织类别、组织列表、职位管理、岗位类别与岗位管理' },
        { t: '角色与菜单', d: '角色类别、角色管理、菜单管理：菜单类型、端/位置、菜单按钮' },
        { t: '登录与账号', d: '注册方式、密码与会话、允许密码重置、密码重置验证方式' },
      ],
    },
    {
      name: '身份源',
      lead: '密码之外，还有社交登录与 Passkey。',
      items: [
        { t: '社交身份源', d: '供应商目录、租户社交配置（入口模式、绑定策略、密钥状态与轮换）、标准社交绑定' },
        { t: 'Passkey', d: 'Passkey RP 配置：启用状态、RP ID、Origins' },
        { t: '多因素认证', d: '认证器、短信验证码、Passkey；敏感操作二次验证' },
      ],
    },
    {
      name: '多租户',
      lead: '每个租户有自己的登录页、流程和策略。',
      items: [
        { t: '认证页外观', d: '品牌信息、视觉样式（主色、顶部栏颜色）、页面覆盖：登录页、注册页、找回密码页、MFA 页、授权确认页' },
        { t: '租户策略', d: 'SSO 会话策略、登录与账号、认证流程配置（继承默认或自定义）、扩展属性配置' },
        { t: '平台侧', d: '租户初始化模板、租户管理：租户ID、管理员、用户数量' },
      ],
    },
  ];

  /** 运维板块的事件行：与「事件 Outbox」同源的事件类型。 */
  const OUTBOX: Readonly<{ time: string; event: string; status: string; ok: boolean }[]> = [
    { time: '10:42:17', event: '授权码签发', status: '已发送', ok: true },
    { time: '09:57:11', event: '令牌刷新', status: '已发送', ok: true },
    { time: '09:48:30', event: '账号锁定', status: '发送中 · 已重试 2 次', ok: false },
    { time: '09:31:02', event: '用户停用', status: '已发送', ok: true },
    { time: '08:14:45', event: '客户端配置变更', status: '已发送', ok: true },
  ];
</script>

<template>
  <!-- 03 接入与管理：应用列表窗口（全页仅有的几个产品窗口之一）。 -->
  <section id="console" class="section own" data-own="console" aria-labelledby="console-h">
    <div class="wrap">
      <div class="section-head">
        <p class="lp-sec-tag">03 · 接入与管理</p>
        <h2 id="console-h" data-reveal="heading">接入之后，<em class="lp-key">都在这里</em>管理</h2>
        <p class="t-lead">每接入一个应用，就在「应用列表」里登记一次。它的客户端配置、回调地址和登录方式，跟着这一行走。</p>
      </div>
      <div class="grid">
        <div class="span-10 start-2"><AppWindow view="apps" /></div>
      </div>
    </div>
  </section>

  <!-- 04 身份与权限：三个窗口板块合并成三张清单卡片。 -->
  <section id="manage" class="section own" data-own="manage" aria-labelledby="manage-h">
    <div class="wrap">
      <div class="section-head">
        <p class="lp-sec-tag">04 · 身份与权限</p>
        <h2 id="manage-h" data-reveal="heading">谁登录、<span class="lp-keep">谁能做什么，</span><em class="lp-key">按租户来管</em></h2>
        <p class="t-lead">组织、身份源、租户三件事各就各位；每一组后面都是一套现成的管理页面。</p>
      </div>
      <div class="lp-trio" data-reveal="fade">
        <div v-for="(group, gi) in MANAGE" :key="group.name" class="lp-trio__card">
          <span class="lp-trio__num">0{{ gi + 1 }}</span>
          <h3>{{ group.name }}</h3>
          <p class="lp-trio__lead">{{ group.lead }}</p>
          <dl class="lp-facts lp-facts--stack">
            <div v-for="item in group.items" :key="item.t" class="lp-facts__row">
              <dt>{{ item.t }}</dt>
              <dd>{{ item.d }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  </section>

  <!-- 05 安全审计：窗口保留。 -->
  <section id="audit" class="section own" data-own="audit" aria-labelledby="audit-h">
    <div class="wrap">
      <div class="section-head">
        <p class="lp-sec-tag">05 · 安全审计</p>
        <h2 id="audit-h" data-reveal="heading"><em class="lp-key">每一次登录</em>都留有记录</h2>
      </div>
      <div class="grid">
        <div class="span-10 start-2"><AppWindow view="audit" /></div>
        <p class="span-6 start-2 lp-note">
          谁、什么时候、从哪个应用登录，成功还是失败，失败带了什么错误码，在「IAM 安全审计」里按时间排着。登录日志审计、操作日志审计、Flow
          解析审计和受保护字段揭示审计，都在「审计中心」里。
        </p>
      </div>
    </div>
  </section>

  <!-- 06 被拦下：错误页小卡，不是大窗口。 -->
  <section id="blocked" class="section own" data-own="blocked" aria-labelledby="blocked-h">
    <div class="wrap">
      <div class="section-head">
        <p class="lp-sec-tag">06 · 被拦下时</p>
        <h2 id="blocked-h" data-reveal="heading">输错太多次，登录<em class="lp-key">被拦下</em></h2>
      </div>
      <div class="grid">
        <p class="span-5 start-2 lp-note lp-note--large">
          尝试次数过多时，认证页显示「登录尝试次数过多」，用户点「返回应用」回到发起登录的地方。请等待锁定时间结束后重新登录；如确认账号异常，请联系所属租户管理员。风险密码在「安全设置」里统一拦截。
        </p>
        <div class="span-6 start-7"><AppWindow view="error" /></div>
      </div>
    </div>
  </section>

  <!-- 07 单点登录：窗口保留，示例应用错位排列。 -->
  <section id="sso" class="section own" data-own="sso" aria-labelledby="sso-h">
    <div class="wrap">
      <div class="section-head">
        <p class="lp-sec-tag">07 · 单点登录</p>
        <h2 id="sso-h" data-reveal="heading"><span class="lp-keep">登录一次，</span>其他应用<em class="lp-key">直接进入</em></h2>
      </div>
      <div class="grid">
        <div class="span-8 start-1">
          <AppWindow view="sso" />
          <p class="lp-note lp-note--tight">单点登录会话有多长、空闲多久算过期，在「SSO 会话策略」里按租户设置。</p>
        </div>
        <ul class="span-4 start-9 lp-prints" aria-label="示例里已接入的应用">
          <li class="lp-prints__label">示例应用</li>
          <li v-for="(app, index) in APPS" :key="app" class="lp-prints__item" :style="{ '--i': index }">
            <b>{{ app }}</b
            ><span>{{ index === 0 ? '已登录' : '直接进入' }}</span>
          </li>
        </ul>
      </div>
    </div>
  </section>

  <!-- 08 运维：事件行清单，不放窗口。 -->
  <section id="ops" class="section own" data-own="ops" aria-labelledby="ops-h">
    <div class="wrap">
      <div class="section-head">
        <p class="lp-sec-tag">08 · 运维</p>
        <h2 id="ops-h" data-reveal="heading">上线之后，<span class="lp-keep">出没出事</span><em class="lp-key">一眼能看出</em></h2>
        <p class="t-lead">审计事件经 Outbox 送出去，没送成的会重试；配置漂移、缓存和工单都在「运维中心」。</p>
      </div>
      <div class="lp-events" data-reveal="fade">
        <div class="lp-events__head"> <span>发生时间</span><span>事件类型</span><span>状态</span> </div>
        <div v-for="row in OUTBOX" :key="row.time + row.event" class="lp-events__row">
          <span class="lp-events__time">{{ row.time }}</span>
          <span class="lp-events__name">{{ row.event }}</span>
          <span class="lp-events__status" :class="row.ok ? 'is-ok' : 'is-wait'">{{ row.status }}</span>
        </div>
      </div>
      <p class="lp-note lp-note--tight">
        上面的每一行，在「事件 Outbox」里都带聚合 ID、重试次数和发送时间；工单、配置漂移体检和缓存管理在「运维中心」。
      </p>
    </div>
  </section>
</template>

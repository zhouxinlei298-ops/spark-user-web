<script setup lang="ts">
  import AppWindow from './AppWindow.vue';

  /** 示例里已经接入的三个应用，只做文字排布。 */
  const APPS: readonly string[] = ['报表中心', '移动办公', '数据网关控制台'];

  /** 各板块的事实：名称是页面名，内容是该页里的菜单、标签或字段。 */
  const ORG: Readonly<{ name: string; fact: string }[]> = [
    { name: '用户与组织', fact: '用户列表、用户组、组织类别、组织列表、职位管理、岗位类别与岗位管理' },
    { name: '角色与菜单', fact: '角色类别、角色管理、菜单管理：菜单类型、端/位置、菜单按钮' },
    { name: '登录与账号', fact: '注册方式、密码与会话、允许密码重置、密码重置验证方式' },
  ];
  const IDENTITY: Readonly<{ name: string; fact: string }[]> = [
    { name: '社交身份源', fact: '供应商目录、租户社交配置（入口模式、绑定策略、密钥状态与轮换）、标准社交绑定' },
    { name: 'Passkey', fact: 'Passkey RP 配置：启用状态、RP ID、Origins' },
    { name: '多因素认证', fact: '认证器、短信验证码、Passkey；敏感操作二次验证' },
  ];
  const TENANT: Readonly<{ name: string; fact: string }[]> = [
    { name: '认证页外观', fact: '品牌信息、视觉样式（主色、顶部栏颜色）、页面覆盖：登录页、注册页、找回密码页、MFA 页、授权确认页' },
    { name: '租户策略', fact: 'SSO 会话策略、登录与账号、认证流程配置（继承默认或自定义）、扩展属性配置' },
    { name: '平台侧', fact: '租户初始化模板、租户管理：租户ID、管理员、用户数量' },
  ];
  const OPERATE: Readonly<{ name: string; fact: string }[]> = [
    { name: '事件 Outbox', fact: '事件类型、聚合ID、重试、状态、发送时间' },
    { name: '运维中心', fact: '工单管理与工单模板、配置漂移体检、缓存管理' },
    { name: '平台安全', fact: 'IAM 签名密钥、数据保护配置、安全审计 Outbox' },
  ];
</script>

<template>
  <!-- 管理控制台：每接入一个应用，就在这里登记一次。 -->
  <section id="console" class="section own" data-own="console" aria-labelledby="console-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="console-h" data-reveal="heading">接入之后，<em class="lp-key">都在这里</em>管理</h2>
        <p class="t-lead">每接入一个应用，就在「应用列表」里登记一次。它的客户端配置、回调地址和登录方式，跟着这一行走。</p>
      </div>
      <div class="grid">
        <div class="span-12 lp-bleed"><AppWindow view="apps" /></div>
      </div>
    </div>
  </section>

  <!-- 组织与权限：谁能登录、能做什么。 -->
  <section id="org" class="section own" data-own="org" aria-labelledby="org-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="org-h" data-reveal="heading">谁能登录、能做什么，按组织和<em class="lp-key">角色</em>管</h2>
        <p class="t-lead">用户挂在组织下，组织分类别、设职位与岗位；角色决定能进哪些菜单、做哪些操作。</p>
      </div>
      <div class="grid">
        <div class="span-12"><AppWindow view="org" /></div>
      </div>
      <dl class="lp-facts lp-facts--three">
        <div v-for="item in ORG" :key="item.name" class="lp-facts__row">
          <dt>{{ item.name }}</dt>
          <dd>{{ item.fact }}</dd>
        </div>
      </dl>
    </div>
  </section>

  <!-- 身份源：文字在左，供应商目录在右。 -->
  <section id="social" class="section own" data-own="social" aria-labelledby="social-h">
    <div class="wrap">
      <div class="grid lp-split">
        <div class="span-5 start-1 lp-split__copy">
          <h2 id="social-h" data-reveal="heading">不止密码，还有<em class="lp-key">社交身份源</em></h2>
          <p class="t-lead">先在「供应商目录」里启用一种身份源，再为租户做好社交配置；Passkey 由 RP 配置统一约束。</p>
          <dl class="lp-facts lp-facts--stack">
            <div v-for="item in IDENTITY" :key="item.name" class="lp-facts__row">
              <dt>{{ item.name }}</dt>
              <dd>{{ item.fact }}</dd>
            </div>
          </dl>
        </div>
        <div class="span-7 start-6 lp-split__win"><AppWindow view="social" /></div>
      </div>
    </div>
  </section>

  <!-- 多租户：窗口在左，文字在右。 -->
  <section id="tenants" class="section own" data-own="tenants" aria-labelledby="tenants-h">
    <div class="wrap">
      <div class="grid lp-split">
        <div class="span-7 start-1 lp-split__win"><AppWindow view="tenants" /></div>
        <div class="span-5 start-8 lp-split__copy">
          <h2 id="tenants-h" data-reveal="heading">多个租户，<em class="lp-key">各有各的</em>登录页、流程和策略</h2>
          <p class="t-lead">每个租户有自己的用户、应用、品牌和认证流程；新租户用初始化模板一次建好。</p>
          <dl class="lp-facts lp-facts--stack">
            <div v-for="item in TENANT" :key="item.name" class="lp-facts__row">
              <dt>{{ item.name }}</dt>
              <dd>{{ item.fact }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  </section>

  <!-- 审计：每一次登录都有记录。 -->
  <section id="audit" class="section own" data-own="audit" aria-labelledby="audit-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="audit-h" data-reveal="heading"><em class="lp-key">每一次登录</em>都留有记录</h2>
      </div>
      <div class="grid">
        <div class="span-12"><AppWindow view="audit" /></div>
        <p class="span-6 start-2 lp-note">
          谁、什么时候、从哪个应用登录，成功还是失败，失败带了什么错误码，在「IAM 安全审计」里按时间排着。登录日志审计、操作日志审计、Flow
          解析审计和受保护字段揭示审计，都在「审计中心」里。
        </p>
      </div>
    </div>
  </section>

  <!-- 失败：被拦下的一步。长标题下面错位放答案。 -->
  <section id="blocked" class="section own" data-own="blocked" aria-labelledby="blocked-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="blocked-h" data-reveal="heading">输错太多次，登录<em class="lp-key">被拦下</em></h2>
      </div>
      <div class="grid">
        <div class="span-6 start-1"><AppWindow view="error" /></div>
        <p class="span-5 start-7 lp-note lp-note--large">
          尝试次数过多时，认证页显示「登录尝试次数过多」，用户点「返回应用」回到发起登录的地方。请等待锁定时间结束后重新登录；如确认账号异常，请联系所属租户管理员。风险密码在「安全设置」里统一拦截。
        </p>
      </div>
    </div>
  </section>

  <!-- 目的地：登录一次，其它应用直接进入。 -->
  <section id="sso" class="section own" data-own="sso" aria-labelledby="sso-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="sso-h" data-reveal="heading">登录一次，其它应用<em class="lp-key">直接进入</em></h2>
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

  <!-- 运维：上线之后。 -->
  <section id="ops" class="section own" data-own="ops" aria-labelledby="ops-h">
    <div class="wrap">
      <div class="section-head">
        <h2 id="ops-h" data-reveal="heading">上线之后，<span class="lp-keep">出没出事</span><em class="lp-key">一眼能看出</em></h2>
        <p class="t-lead">审计事件经 Outbox 送出去，没送成的会重试；配置漂移、缓存和工单都在「运维中心」。</p>
      </div>
      <div class="grid">
        <div class="span-12"><AppWindow view="ops" /></div>
      </div>
      <dl class="lp-facts lp-facts--three">
        <div v-for="item in OPERATE" :key="item.name" class="lp-facts__row">
          <dt>{{ item.name }}</dt>
          <dd>{{ item.fact }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { CONSOLE_HREF, SERVER_REPOS, WEB_REPOS } from '../links';

  /** 接入一个应用要做的四件事，每一步都对应管理控制台里的一个页面。 */
  const STEPS: Readonly<{ title: string; text: string }[]> = [
    { title: '新建应用', text: '在「应用列表」里新建应用，填写应用名称。' },
    { title: '登记回调地址', text: '在应用详情里填「登录回调地址」，打开「启用 PKCE」。' },
    { title: '配置登录流程', text: '在「认证流程配置」里选择继承默认，或者自定义。' },
    {
      title: '应用发起登录',
      text: '应用用授权码 + PKCE 发起登录。用户登录一次，会话有效期内进入其他应用不再登录。',
    },
  ];
</script>

<template>
  <section id="next" class="section own ground-inverse bg-deep" data-own="next" aria-labelledby="next-h">
    <div class="wrap">
      <div class="section-head">
        <p class="lp-sec-tag">09 · 四步接入</p>
        <h2 id="next-h" data-reveal="heading"><em class="lp-key">四步</em>接入一个应用</h2>
      </div>
      <div class="grid">
        <ol class="span-12 lp-next">
          <li v-for="(step, index) in STEPS" :key="step.title" class="lp-next__step">
            <span class="lp-next__num">{{ index + 1 }}</span>
            <div class="lp-next__text">
              <h3>{{ step.title }}</h3>
              <p>{{ step.text }}</p>
            </div>
          </li>
        </ol>
        <div class="span-12 lp-close">
          <p class="lp-close__note">下一步：进入管理控制台，从第 1 步开始。</p>
          <a class="ts-button lp-close__btn" :href="CONSOLE_HREF"><span>进入管理控制台</span></a>
        </div>
        <dl class="span-12 lp-repos">
          <div class="lp-repos__group">
            <dt>前端源码</dt>
            <dd>
              <a
                v-for="repo in WEB_REPOS"
                :key="repo.href"
                class="lp-repos__link"
                :href="repo.href"
                target="_blank"
                rel="noopener noreferrer"
              >
                <img class="lp-repos__logo" :class="{ 'is-ink': repo.ink }" :src="repo.icon" alt="" width="18" height="18" />
                <span>{{ repo.name }}</span
                ><small>{{ repo.label }}</small>
              </a>
            </dd>
          </div>
          <div class="lp-repos__group">
            <dt>服务端源码</dt>
            <dd>
              <a
                v-for="repo in SERVER_REPOS"
                :key="repo.href"
                class="lp-repos__link"
                :href="repo.href"
                target="_blank"
                rel="noopener noreferrer"
              >
                <img class="lp-repos__logo" :class="{ 'is-ink': repo.ink }" :src="repo.icon" alt="" width="18" height="18" />
                <span>{{ repo.name }}</span
                ><small>{{ repo.label }}</small>
              </a>
            </dd>
          </div>
        </dl>
      </div>
    </div>
  </section>
</template>

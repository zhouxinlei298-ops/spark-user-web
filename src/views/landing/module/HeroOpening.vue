<script setup lang="ts">
  import AppWindow from './AppWindow.vue';

  /**
   * 开场：左侧大字标题、一句说明、两个动作；右侧一个完整的管理控制台窗口。
   * 登录页与授权确认页的展示交给下面的「来源」板块，首屏不再叠放三张卡片。
   */
</script>

<template>
  <section class="ts-exploded lp-hero" aria-labelledby="hero-title">
    <nav class="menu" data-ts-menu aria-label="主导航">
      <a class="menu__home" rel="home" href="#top">
        <img class="menu__logo" src="/landing/spark-logo.svg" alt="" width="28" height="29" />
        <span>Spark 统一认证管理平台</span>
      </a>
      <a href="#next" data-ts-keep>接入步骤</a>
    </nav>

    <h1 id="hero-title" class="title ts-title"><em class="lp-key">一个账号</em>，<br />登录所有应用</h1>

    <p class="context"> Spark 统一认证管理平台是 OAuth 2.0 与 OpenID Connect 提供方：多租户、多应用，一处登录、统一管理。 </p>

    <div class="action">
      <a class="ts-button" href="/"><span>进入管理控制台</span></a>
      <a class="lp-hero__ghost" href="#next">接入步骤</a>
    </div>

    <div class="work">
      <AppWindow view="apps" />
    </div>
  </section>
</template>

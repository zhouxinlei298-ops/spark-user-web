<script setup lang="ts">
  import { computed, ref } from 'vue';
  import AppWindow from './AppWindow.vue';
  import { sliceOf, useScrollProgress } from './use-stage';

  /**
   * 开场（exploded）：一个应用窗口的三个「部件」——管理控制台、登录、授权确认。
   * 页面加载时沿组装轴推开、露出接缝；首屏内按先后顺序合拢。标题留在窗口外面。
   */
  const opening = ref<HTMLElement | null>(null);
  const { progress, pinnable } = useScrollProgress(opening, () => window.innerHeight * 0.5);
  const first = computed(() => (pinnable.value ? sliceOf(progress.value, 0, 0.55) : 1));
  const second = computed(() => (pinnable.value ? sliceOf(progress.value, 0.45, 1) : 1));
</script>

<template>
  <section ref="opening" class="ts-exploded lp-hero" aria-labelledby="hero-title">
    <nav class="menu" data-ts-menu aria-label="主导航">
      <a class="menu__home" rel="home" href="#top">
        <img class="menu__logo" src="/landing/spark-logo.svg" alt="" width="28" height="29" />
        <span>Spark 统一认证管理平台</span>
      </a>
      <a href="#next" data-ts-keep>接入步骤</a>
    </nav>

    <h1 id="hero-title" class="title ts-title"><em class="lp-key">一个账号</em>，<span class="lp-keep">登录所有应用</span></h1>

    <div class="work">
      <div class="xas" :style="{ '--a': first, '--b': second }">
        <div class="xas__base">
          <span class="xas__name">管理控制台</span>
          <AppWindow view="apps" />
        </div>
        <div class="xas__part xas__part--a">
          <span class="xas__name">登录</span>
          <AppWindow view="signin" bare />
        </div>
        <div class="xas__part xas__part--b">
          <span class="xas__name">授权确认</span>
          <AppWindow view="consent" bare />
        </div>
      </div>
    </div>

    <p class="context">
      Spark 统一认证管理平台是 OAuth 2.0 与 OpenID Connect 提供方。多租户、多应用的登录、多因素认证、单点登录和访问权限，都在这里统一管理。
    </p>
    <div class="action"
      ><a class="ts-button" href="/"><span>进入管理控制台</span></a></div
    >
  </section>
</template>

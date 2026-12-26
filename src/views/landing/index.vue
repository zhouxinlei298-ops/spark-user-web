<script setup lang="ts">
  import ConsoleStory from './module/ConsoleStory.vue';
  import HeroOpening from './module/HeroOpening.vue';
  import LoginStory from './module/LoginStory.vue';
  import NextSteps from './module/NextSteps.vue';
  import PlatformMap from './module/PlatformMap.vue';
  import StatsBand from './module/StatsBand.vue';
  import { CONSOLE_HREF, WEB_REPOS } from './links';
</script>

<template>
  <main id="top">
    <HeroOpening />
    <StatsBand />
    <PlatformMap />
    <LoginStory />
    <ConsoleStory />
    <NextSteps />
  </main>
  <footer class="lp-foot ground-inverse bg-deep">
    <div class="lp-foot__row">
      <a class="lp-foot__brand" href="#top">
        <img src="/landing/spark-logo.svg" alt="" width="24" height="25" />
        <span>Spark 统一认证管理平台</span>
      </a>
      <nav class="lp-foot__nav" aria-label="页脚">
        <a :href="CONSOLE_HREF">管理控制台</a>
        <a href="#next">接入步骤</a>
        <a v-for="repo in WEB_REPOS" :key="repo.name" :href="repo.href" target="_blank" rel="noopener noreferrer">{{ repo.name }}</a>
      </nav>
    </div>
    <p class="lp-foot__note">产品名称与标志归其各自所有者所有。</p>
  </footer>
</template>

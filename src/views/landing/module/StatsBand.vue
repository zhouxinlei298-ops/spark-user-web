<script setup lang="ts">
  /** 四个数字都能在管理台里数出来：认证页取自「认证页外观」的页面覆盖，二次验证取自多因素验证的方式，
   *  审计取自「审计中心」的五个入口，管理域是侧栏的六个一级菜单。 */
  const STATS: Readonly<{ value: string; unit: string; note: string }[]> = [
    { value: '5', unit: '类认证页', note: '登录、注册、找回密码、MFA、授权确认，每一页都能换成租户自己的品牌' },
    { value: '3', unit: '种二次验证', note: '认证器、短信验证码、Passkey' },
    { value: '5', unit: '类审计', note: 'IAM 安全审计、登录日志、操作日志、Flow 解析、受保护字段揭示' },
    { value: '6', unit: '大管理域', note: '工作台、组织与权限、应用与身份、安全与审计、租户配置、运维中心' },
  ];
</script>

<template>
  <section class="lp-stats" aria-label="可数的功能规模">
    <ul class="lp-stats__wrap">
      <li v-for="stat in STATS" :key="stat.unit" class="lp-stats__item">
        <p class="lp-stats__figure">
          <b>{{ stat.value }}</b>
          <span>{{ stat.unit }}</span>
        </p>
        <p class="lp-stats__note">{{ stat.note }}</p>
      </li>
    </ul>
  </section>
</template>

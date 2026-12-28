<script setup lang="ts">
  /**
   * 关系图：接入的应用 → 统一认证 → 身份源与验证方式。
   * 内容与工作区文档库里的 archify 架构图同源（docs/spark-user-web/diagrams/process/landing/platform-overview）。
   */
  const SOURCES: Readonly<{ label: string; icon: string; sub: string }[]> = [
    { label: '报表中心', icon: 'ui:activity', sub: 'Web 应用' },
    { label: '移动办公', icon: 'ui:smartphone', sub: '移动应用' },
    { label: '数据网关控制台', icon: 'ui:server', sub: 'Web 应用' },
    { label: '合作方门户', icon: 'ui:globe', sub: 'Web 应用' },
  ];
  const TARGETS: Readonly<{ label: string; icon: string; sub: string }[]> = [
    { label: '账号密码', icon: 'ui:key-round', sub: '凭据与会话' },
    { label: '社交身份源', icon: 'github', sub: 'GitHub · Gitee' },
    { label: '多因素认证', icon: 'ui:fingerprint-pattern', sub: '认证器 · 短信 · Passkey' },
    { label: '安全审计', icon: 'ui:scroll-text', sub: '登录日志 · 操作日志' },
  ];
  const ALT =
    '接入的应用把登录请求送到统一认证；平台核对账号密码，或转向 GitHub、Gitee 这样的社交身份源，必要时再做一次多因素认证；之后回调应用、签发令牌，并留下审计记录。';
  const spec = JSON.stringify({
    layout: 'bowtie',
    alt: ALT,
    sources: SOURCES,
    // 核心用主色（组件默认是墨色方块），与连线、光点和页面的蓝白体系统一
    core: { label: '统一认证', icon: 'ui:shield-check', tone: 'accent' },
    // 三列节点的最大间距：默认 96px 会让节点挤在容器中间，这里放宽让节点随全宽容器铺开
    gapMax: 200,
    targets: TARGETS,
  });
  const sourceNames = SOURCES.map((item) => item.label).join('、');
  const targetNames = TARGETS.map((item) => item.label).join(' · ');

  const STATS: Readonly<{ value: string; unit: string; note: string }[]> = [
    { value: '5', unit: '类认证页', note: '登录、注册、找回密码、MFA、授权确认，每一页都能换成租户自己的品牌' },
    { value: '3', unit: '种二次验证', note: '认证器、短信验证码、Passkey' },
    { value: '5', unit: '类审计', note: 'IAM 安全审计、登录日志、操作日志、Flow 解析、受保护字段揭示' },
    { value: '6', unit: '大管理域', note: '工作台、组织与权限、应用与身份、安全与审计、租户配置、运维中心' },
  ];
</script>

<template>
  <section id="map" class="section own" data-own="map" aria-labelledby="map-h">
    <div class="wrap">
      <div class="lp-stats">
        <ul class="lp-stats__wrap">
          <li v-for="stat in STATS" :key="stat.unit" class="lp-stats__item">
            <p class="lp-stats__figure">
              <b>{{ stat.value }}</b>
              <span>{{ stat.unit }}</span>
            </p>
            <p class="lp-stats__note">{{ stat.note }}</p>
          </li>
        </ul>
      </div>
      <div class="section-head">
        <h2 id="map-h" data-reveal="heading"
          ><span class="lp-keep">应用、</span><span class="lp-keep">身份源、</span><span class="lp-keep">平台，</span
          ><em class="lp-key">怎么连起来</em></h2
        >
        <p class="t-lead">每个应用只连统一认证一处；用哪种方式登录、要不要二次验证，由平台按租户的配置决定。</p>
      </div>
      <div class="lp-diagram">
        <div class="dg" role="img" :aria-label="ALT" :data-diagram="spec"></div>
      </div>
      <!-- 手机上关系图只显示图标：图下补一份文字说明（图的 alt 已有完整等价文字，这里对读屏隐藏） -->
      <p class="lp-diagram__legend" aria-hidden="true">
        <span>{{ sourceNames }}</span>
        <b>→ 统一认证 →</b>
        <span>{{ targetNames }}</span>
      </p>
    </div>
  </section>
</template>

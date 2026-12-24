<template>
  <div v-if="password" class="password-strength" aria-live="polite">
    <div class="password-strength__summary">
      <div class="password-strength__bars" role="img" :aria-label="`密码强度：${strengthLabel}`">
        <i
          v-for="index in 3"
          :key="index"
          class="password-strength__bar"
          :class="{ 'is-on': index <= strengthLevel, [`is-${strengthTone}`]: index <= strengthLevel }"
        />
      </div>
      <span class="password-strength__label" :class="`is-${strengthTone}`">强度：{{ strengthLabel }}</span>
    </div>
    <ul v-if="showRules" class="password-strength__rules">
      <li v-for="rule in ruleResults" :key="rule.key" :class="{ 'is-passed': rule.passed }">
        <span class="password-strength__mark" aria-hidden="true">{{ rule.passed ? '✓' : '·' }}</span>
        {{ rule.label }}
      </li>
    </ul>
  </div>
</template>

<script lang="ts" setup>
  import { computed } from 'vue';

  const props = defineProps({
    password: { type: String, default: '' },
    minLength: { type: Number, default: 6 },
    requireUpperLower: { type: Boolean, default: false },
    requireDigit: { type: Boolean, default: true },
    requireSpecial: { type: Boolean, default: false },
    showRules: { type: Boolean, default: true },
  });

  const ruleResults = computed(() => [
    { key: 'length', label: `至少 ${props.minLength} 位`, passed: props.password.length >= props.minLength },
    {
      key: 'letter',
      label: props.requireUpperLower ? '含大小写字母' : '含字母',
      passed: props.requireUpperLower ? /[a-z]/.test(props.password) && /[A-Z]/.test(props.password) : /[a-zA-Z]/.test(props.password),
    },
    ...(props.requireDigit ? [{ key: 'digit', label: '含数字', passed: /\d/.test(props.password) }] : []),
    ...(props.requireSpecial ? [{ key: 'special', label: '含特殊字符', passed: /[^A-Za-z0-9]/.test(props.password) }] : []),
  ]);

  const allRulesPassed = computed(() => ruleResults.value.every((rule) => rule.passed));
  const highThreshold = computed(() => Math.max(props.minLength * 1.5, props.minLength + 4));

  const strengthLevel = computed(() => {
    if (!props.password) return 0;
    if (!allRulesPassed.value) return 1;
    return props.password.length >= highThreshold.value ? 3 : 2;
  });
  const strengthTone = computed(() => ['danger', 'danger', 'warning', 'success'][strengthLevel.value] || 'danger');
  const strengthLabel = computed(() => ['', '低', '中', '高'][strengthLevel.value] || '低');
</script>

<style scoped lang="less">
  .password-strength {
    margin-top: 8px;
  }

  .password-strength__summary {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .password-strength__bars {
    display: inline-flex;
    gap: 4px;
  }

  .password-strength__bar {
    width: 28px;
    height: 4px;
    background: var(--sp-color-fill-subtle);
    border-radius: var(--sp-border-radius-base);

    &.is-danger {
      background: var(--sp-color-solid-danger);
    }

    &.is-warning {
      background: var(--sp-color-solid-warning);
    }

    &.is-success {
      background: var(--sp-color-solid-success);
    }
  }

  .password-strength__label {
    color: var(--sp-color-text-tertiary);
    font-size: 12px;

    &.is-warning {
      color: var(--sp-color-text-warning);
    }

    &.is-success {
      color: var(--sp-color-text-success);
    }
  }

  .password-strength__rules {
    margin: 4px 0 0;
    padding: 0;
    color: var(--sp-color-text-tertiary);
    font-size: 12px;
    list-style: none;

    li {
      display: flex;
      gap: 4px;
      align-items: center;
      line-height: 20px;
    }

    li.is-passed {
      color: var(--sp-color-text-success);
    }
  }

  .password-strength__mark {
    width: 12px;
    text-align: center;
  }
</style>

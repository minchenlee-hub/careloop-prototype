<script setup lang="ts">
import { computed } from 'vue'
import { lightMeta } from '../stores/care'
import Icon from './Icon.vue'
import type { Light } from '../types'

const props = defineProps<{ light: Light; large?: boolean }>()
const meta = computed(() => lightMeta[props.light])
</script>

<template>
  <div class="badge" :class="[meta.cls, { large }]">
    <span class="icon" aria-hidden="true"><Icon :name="meta.icon" :size="large ? 20 : 15" :weight="700" /></span>
    <span>{{ meta.label }}</span>
  </div>
</template>

<style scoped>
.badge {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 6px 12px; border-radius: 999px; font-weight: 700; font-size: 14px;
}
.badge.large { font-size: 18px; padding: 12px 18px; border-radius: var(--radius); width: 100%; }
.icon {
  display: inline-grid; place-items: center; width: 22px; height: 22px;
  border-radius: 50%; color: #fff; font-size: 13px;
}
.large .icon { width: 30px; height: 30px; font-size: 16px; }
.light-red { background: var(--red-soft); color: var(--red); }
.light-red .icon { background: var(--red); }
.light-amber { background: var(--amber-soft); color: var(--amber); }
.light-amber .icon { background: var(--amber); }
.light-green { background: var(--green-soft); color: var(--green); }
.light-green .icon { background: var(--green); }
</style>

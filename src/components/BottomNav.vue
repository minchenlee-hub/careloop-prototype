<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Icon from './Icon.vue'

const route = useRoute()
const router = useRouter()

const careRoutes = ['intake', 'triage', 'summary', 'vet', 'order', 'plan', 'followup']
const active = computed(() => {
  const n = route.name as string
  if (n === 'profile') return 'home'
  if (n === 'records' || n === 'record') return 'records'
  if (careRoutes.includes(n)) return 'care'
  if (n === 'pets' || n === 'create' || n === 'edit') return 'pets'
  return ''
})

const tabs = [
  { key: 'home', label: '首頁', icon: 'home', to: '/' },
  { key: 'care', label: '照護', icon: 'medical_services', to: '/plan' },
  { key: 'records', label: '紀錄', icon: 'history', to: '/records' },
  { key: 'pets', label: '毛孩', icon: 'pets', to: '/pets' },
]
</script>

<template>
  <nav class="tabbar" aria-label="主導覽">
    <button
      v-for="t in tabs" :key="t.key"
      class="tab" :class="{ on: active === t.key }"
      @click="router.push(t.to)"
    >
      <Icon :name="t.icon" :size="24" :fill="active === t.key" />
      <span>{{ t.label }}</span>
    </button>
  </nav>
</template>

<style scoped>
.tabbar {
  position: sticky; bottom: 0; z-index: 6;
  display: flex; background: #fff;
  box-shadow: 0 -2px 14px rgba(46, 42, 38, .10);
  padding: 8px 6px calc(8px + env(safe-area-inset-bottom, 0px));
}
.tab {
  flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px;
  border: none; background: none; cursor: pointer; font: inherit; font-size: 11px;
  color: var(--neutral-500); padding: 4px 0;
}
.tab.on { color: var(--primary); font-weight: 700; }
</style>

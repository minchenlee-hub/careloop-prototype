<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useCare } from '../stores/care'
import Disclaimer from '../components/Disclaimer.vue'
import AiLoading from '../components/AiLoading.vue'
import Icon from '../components/Icon.vue'

const care = useCare()
const router = useRouter()
const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('zh-TW', { month: 'long', day: 'numeric' }) : '')
</script>

<template>
  <div class="stack">
    <AiLoading v-if="care.loading && !care.plainOrder" :text="care.loading" />
    <template v-if="care.plainOrder">
      <div class="verified" role="note">
        <Icon name="verified" :size="18" fill />
        由 {{ care.order.vetName }} 確認於 {{ fmt(care.order.confirmedAt) }}・{{ care.order.clinic }}
      </div>

      <section class="card card-medical stack">
        <h3 class="section-title">醫師說了什麼</h3>
        <p v-for="(p, i) in care.plainOrder.explanation" :key="i">{{ p }}</p>
      </section>

      <section class="card">
        <h3 class="section-title">你要做的事</h3>
        <ul class="clean todos">
          <li v-for="t in care.plainOrder.todos" :key="t.id">
            <span class="check" aria-hidden="true" />
            <span class="spacer">{{ t.text }}</span>
            <span class="tag">{{ t.when }}</span>
          </li>
        </ul>
      </section>

      <details class="card">
        <summary>查看醫師原文</summary>
        <pre>{{ care.order.text }}</pre>
      </details>

      <button class="btn btn-primary" @click="router.push('/plan')">開始照護計畫</button>
    </template>
    <p v-else-if="!care.loading" class="muted">還沒有收到醫囑。<RouterLink to="/vet">到獸醫視角輸入</RouterLink></p>
    <Disclaimer />
  </div>
</template>

<style scoped>
.verified { display: flex; gap: 8px; align-items: center; padding: 10px 14px; border-radius: var(--radius-sm); background: var(--green-soft); color: var(--green); font-weight: 600; font-size: 14px; }
.todos li { display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--neutral-100); }
.todos li:last-child { border-bottom: none; }
.check { width: 20px; height: 20px; border-radius: 6px; border: 2px solid var(--brand-300); flex-shrink: 0; }
summary { font-weight: 600; cursor: pointer; }
pre { white-space: pre-wrap; font: inherit; font-size: 14px; color: var(--neutral-700); margin: 10px 0 0; }
</style>

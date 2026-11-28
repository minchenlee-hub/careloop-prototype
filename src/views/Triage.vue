<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useCare } from '../stores/care'
import TriageBadge from '../components/TriageBadge.vue'
import Disclaimer from '../components/Disclaimer.vue'
import AiLoading from '../components/AiLoading.vue'

const care = useCare()
const router = useRouter()

async function toSummary() {
  if (!care.summary) {
    router.push('/summary')
    await care.makeSummary()
  } else router.push('/summary')
}
</script>

<template>
  <div class="stack">
    <template v-if="care.triage">
      <TriageBadge :light="care.triage.light" large />

      <section class="card card-medical">
        <h3 class="section-title">{{ care.triage.light === 'red' ? '偵測到的緊急訊號' : '你提到的變化' }}</h3>
        <ul v-if="care.triage.matched.length"><li v-for="m in care.triage.matched" :key="m">{{ m }}</li></ul>
        <p v-else class="muted">沒有偵測到需要特別留意的變化。</p>
        <p class="advice">{{ care.triage.advice }}</p>
        <p class="muted src">{{ care.triage.light === 'red' ? '紅燈由系統的緊急症狀清單判斷。' : '燈號由系統規則判斷，說明文字由 AI 產生。' }}</p>
      </section>

      <template v-if="care.triage.light === 'red'">
        <a class="btn btn-primary" href="tel:">撥打動物醫院電話</a>
        <button class="btn btn-ghost" @click="toSummary">同時產生摘要，帶去急診</button>
      </template>
      <button v-else class="btn btn-primary" @click="toSummary">整理成就醫前摘要</button>
    </template>
    <template v-else>
      <AiLoading v-if="care.loading" :text="care.loading" />
      <p v-else class="muted">請先完成 AI 問診。<RouterLink to="/intake">回到問診</RouterLink></p>
    </template>

    <Disclaimer />
  </div>
</template>

<style scoped>
ul { margin: 0 0 12px; padding-left: 20px; }
.advice { font-weight: 500; }
.src { margin-top: 8px; font-size: 12px; }
</style>

<script setup lang="ts">
import { ref } from 'vue'
import { useCare } from '../stores/care'
import TriageBadge from '../components/TriageBadge.vue'
import Disclaimer from '../components/Disclaimer.vue'

const care = useCare()
const intake = ref(50)
const fluid = ref(true)
const note = ref('')

function save() {
  care.addLog(intake.value, fluid.value, note.value || undefined)
  note.value = ''
}
</script>

<template>
  <div class="stack">
    <section class="card">
      <h3 class="section-title">診後照護紀錄</h3>
      <div class="logs">
        <div v-for="l in care.logs" :key="l.day" class="log">
          <span class="bar"><i :class="{ low: l.intakePercent < 60 }" :style="{ height: l.intakePercent + '%' }" /></span>
          <span>{{ l.day }}</span>
        </div>
      </div>
      <p class="muted">每日食量（相對平常的百分比）</p>
    </section>

    <section class="card stack">
      <h3 class="section-title">第 {{ care.nextDay }} 天紀錄</h3>
      <label class="slider">
        <span>今天吃了平常的 <strong>{{ intake }}%</strong></span>
        <input v-model.number="intake" type="range" min="0" max="100" step="5" />
      </label>
      <label class="row"><input v-model="fluid" type="checkbox" /> 已完成皮下輸液</label>
      <input v-model="note" type="text" placeholder="備註（例如：把新飼料挑掉）" />
      <button class="btn btn-primary" @click="save">儲存今天紀錄</button>
    </section>

    <section v-if="care.intakeAlert.light === 'amber'" class="card stack alert">
      <TriageBadge light="amber" />
      <p><strong>{{ care.intakeAlert.reason }}</strong>。食量明顯下降值得讓醫院知道，建議主動聯繫{{ care.order.clinic }}，並附上最近的紀錄。</p>
    </section>

    <Disclaimer />
  </div>
</template>

<style scoped>
.logs { display: flex; gap: 6px; align-items: flex-end; height: 90px; margin: 8px 0; overflow-x: auto; }
.log { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; color: var(--neutral-500); min-width: 28px; }
.bar { width: 22px; height: 64px; border-radius: 6px; background: var(--neutral-100); display: flex; align-items: flex-end; overflow: hidden; }
.bar i { display: block; width: 100%; background: var(--green); opacity: .7; }
.bar i.low { background: var(--amber); opacity: 1; }
.slider { display: flex; flex-direction: column; gap: 6px; }
.slider input { accent-color: var(--primary); width: 100%; }
.alert { border: 2px solid var(--amber); }
</style>

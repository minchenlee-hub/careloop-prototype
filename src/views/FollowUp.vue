<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCare } from '../stores/care'
import TriageBadge from '../components/TriageBadge.vue'
import SummaryCard from '../components/SummaryCard.vue'
import Disclaimer from '../components/Disclaimer.vue'
import AiLoading from '../components/AiLoading.vue'
import Icon from '../components/Icon.vue'
import ExportSheet from '../components/ExportSheet.vue'

const care = useCare()
const router = useRouter()
const intake = ref(50)
const fluid = ref(true)
const note = ref('')
const reported = ref(false)
const recheckDate = ref(new Date().toLocaleDateString('sv-SE'))

function save() {
  care.addLog(intake.value, fluid.value, note.value || undefined)
  note.value = ''
  reported.value = false
}

function completeRecheck() {
  const id = care.completeRecheck(recheckDate.value)
  if (id) router.push(`/records/${id}`)
}
</script>

<template>
  <div class="stack">
    <section class="card">
      <h3 class="section-title">診後紀錄</h3>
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
      <p><strong>{{ care.intakeAlert.reason }}</strong>。食量明顯下降值得讓醫院知道，建議聯繫{{ care.order.clinic }}，並附上最近的紀錄。</p>
      <button class="btn btn-ghost" @click="reported = true"><Icon v-if="reported" name="check" :size="18" />{{ reported ? '已把紀錄傳給醫院' : '把紀錄傳給醫院' }}</button>
    </section>

    <section class="card stack">
      <h3 class="section-title">下次回診</h3>
      <p>{{ care.order.recheckInDays }} 天後回診。按下按鈕，CareLoop 會把診後紀錄整理成新的就醫前摘要。</p>
      <AiLoading v-if="care.loading" :text="care.loading" />
      <button class="btn btn-primary" :disabled="!!care.loading" @click="care.makeRecheck()">產生回診摘要</button>
    </section>

    <template v-if="care.recheck">
      <ExportSheet
        :file-base="`回診前摘要-${care.pet.name}`"
        share-title="回診前摘要"
        hint="回診時出示、傳給診所或列印。這份摘要整理了診後的照護紀錄。"
      >
        <SummaryCard :pet="care.pet" :summary="care.recheck" title="回診前摘要" />
      </ExportSheet>

      <section class="card visit stack">
        <div class="row between">
          <h3 class="section-title nomargin">回診摘要紀錄</h3>
          <button class="link" @click="router.push('/records')">查看紀錄</button>
        </div>
        <p class="saved"><Icon name="check_circle" :size="18" fill /> 已自動存成回診摘要紀錄</p>
        <template v-if="care.activeRecheck?.status === '已完成'">
          <p class="done-note"><Icon name="event_available" :size="18" /> 已完成回診・{{ new Date(care.activeRecheck.date).toLocaleDateString('zh-TW') }}</p>
        </template>
        <template v-else>
          <p class="muted small">回診後按「完成回診」，會把這次的就醫摘要紀錄一併結案。</p>
          <label class="date">回診日期<input v-model="recheckDate" type="date" /></label>
          <button class="btn btn-primary" @click="completeRecheck"><Icon name="event_available" :size="18" /> 完成回診</button>
        </template>
      </section>
    </template>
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
.visit, .done { background: var(--brand-100); box-shadow: none; }
.nomargin { margin: 0; }
.small { font-size: 13px; }
.date { display: flex; flex-direction: column; gap: 4px; font-size: 13px; font-weight: 600; color: var(--neutral-700); }
.saved { display: flex; align-items: center; gap: 6px; font-weight: 700; color: var(--green); }
.done-note { display: flex; align-items: center; gap: 6px; font-weight: 700; color: var(--brand-600); }
.row.between { display: flex; align-items: center; justify-content: space-between; }
.link { border: none; background: none; color: var(--primary); text-decoration: underline; cursor: pointer; font: inherit; font-size: 13px; }
</style>

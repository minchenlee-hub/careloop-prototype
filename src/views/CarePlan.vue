<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCare } from '../stores/care'
import { ai } from '../services/ai'
import { restingEnergy } from '../rules/nutrition'
import Disclaimer from '../components/Disclaimer.vue'
import Icon from '../components/Icon.vue'
import SummaryCard from '../components/SummaryCard.vue'
import ExportSheet from '../components/ExportSheet.vue'
import AiLoading from '../components/AiLoading.vue'

const care = useCare()
const router = useRouter()
const day = ref(Math.min(care.nextDay, care.order.transitionDays))
const tip = ref('')
const recheckDate = ref(new Date().toLocaleDateString('sv-SE'))
const today = computed(() => care.schedule.find(d => d.day === day.value) ?? care.schedule.at(-1)!)
const rer = computed(() => Math.round(restingEnergy(care.pet.weightKg)))

async function loadTip() {
  tip.value = ''
  tip.value = await ai.careTip(care.pet, day.value, care.order, care.logs)
}
onMounted(loadTip)
watch(day, loadTip)

function completeRecheck() {
  const id = care.completeRecheck(recheckDate.value)
  if (id) router.push(`/records/${id}`)
}
</script>

<template>
  <div class="stack">
   <template v-if="care.order.confirmedAt">
    <section class="card">
      <div class="row">
        <h3 class="section-title">換食進度</h3>
        <span class="spacer" />
        <span class="tag">第 {{ day }} / {{ care.order.transitionDays }} 天</span>
      </div>
      <div class="days">
        <button
          v-for="d in care.schedule" :key="d.day" class="day" :class="{ on: d.day === day }"
          @click="day = d.day"
        >
          <span>{{ d.day }}</span>
          <span class="bar"><i :style="{ height: d.newRatio * 100 + '%' }" /></span>
        </button>
      </div>
    </section>

    <section class="card card-medical">
      <h3 class="section-title">今天的份量（全天，分早晚兩餐）</h3>
      <div class="portions">
        <div>
          <strong>{{ today.newGrams }} g</strong>
          <span class="muted">{{ care.order.newFood.name }}</span>
        </div>
        <div>
          <strong>{{ today.oldGrams }} g</strong>
          <span class="muted">{{ care.pet.currentFood.name }}</span>
        </div>
      </div>
      <p class="calc">
        每日熱量 {{ care.kcal }} kcal ＝ 靜息能量 {{ rer }} kcal（70 × {{ care.pet.weightKg }}<sup>0.75</sup>）× 醫師指定係數 {{ care.order.energyFactor }}
      </p>
    </section>

    <section class="card">
      <h3 class="section-title">今天要做的事</h3>
      <ul class="clean todos">
        <li><Icon name="restaurant" :size="18" /> 早晚各一餐，依上方份量</li>
        <li><Icon name="water_drop" :size="18" /> 皮下輸液 {{ care.order.fluidMl }} ml</li>
        <li><Icon name="edit_note" :size="18" /> 晚上記錄食量與精神</li>
      </ul>
    </section>

    <section class="card tip">
      <h3 class="section-title">照護小提醒</h3>
      <p>{{ tip || '…' }}</p>
    </section>

    <button class="btn btn-primary" @click="router.push('/followup')">記錄今天的狀況</button>

    <section class="card stack">
      <h3 class="section-title">下次回診</h3>
      <p>{{ care.order.recheckInDays }} 天後回診。CareLoop 會把診後照護紀錄整理成回診前摘要。</p>
      <p v-if="!care.logs.length" class="muted hint">請先按上方「記錄今天的狀況」記錄並儲存，才能產生回診摘要。</p>
      <AiLoading v-if="care.loading" :text="care.loading" />
      <button class="btn btn-primary" :disabled="!!care.loading || !care.logs.length" @click="care.makeRecheck()">產生回診摘要</button>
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
   </template>

   <section v-else class="card empty-plan">
     <Icon name="medical_services" :size="40" />
     <p class="muted">{{ care.pet.name }} 還沒有醫囑與照護計畫。完成就醫、輸入醫師醫囑後，這裡會自動產生換食與每日照護計畫。</p>
     <button class="btn btn-ghost" @click="router.push('/records')">查看摘要紀錄</button>
   </section>

    <Disclaimer />
  </div>
</template>

<style scoped>
.days { display: flex; gap: 6px; margin-top: 8px; }
.day { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; border: none; background: none; cursor: pointer; font: inherit; font-size: 12px; color: var(--neutral-500); }
.day.on { color: var(--primary); font-weight: 700; }
.bar { width: 100%; height: 48px; border-radius: 6px; background: var(--neutral-100); display: flex; align-items: flex-end; overflow: hidden; }
.bar i { display: block; width: 100%; background: var(--brand-300); }
.day.on .bar { outline: 2px solid var(--primary); }
.portions { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.portions div { display: flex; flex-direction: column; }
.portions strong { font-size: 26px; color: var(--brand-600); }
.calc { margin-top: 12px; font-size: 12px; color: var(--neutral-500); }
.clean li { padding: 6px 0; }
.todos li { display: flex; align-items: center; gap: 8px; }
.todos .icon { color: var(--brand-600); }
.empty-plan { display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; color: var(--neutral-500); padding: 28px 18px; }
.tip { background: var(--brand-100); box-shadow: none; }
.hint { font-size: 13px; }
.visit { background: var(--brand-100); box-shadow: none; }
.nomargin { margin: 0; }
.small { font-size: 13px; }
.date { display: flex; flex-direction: column; gap: 4px; font-size: 13px; font-weight: 600; color: var(--neutral-700); }
.saved { display: flex; align-items: center; gap: 6px; font-weight: 700; color: var(--green); }
.done-note { display: flex; align-items: center; gap: 6px; font-weight: 700; color: var(--brand-600); }
.row.between { display: flex; align-items: center; justify-content: space-between; }
.link { border: none; background: none; color: var(--primary); text-decoration: underline; cursor: pointer; font: inherit; font-size: 13px; }
</style>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCare } from '../stores/care'
import SummaryCard from '../components/SummaryCard.vue'
import Disclaimer from '../components/Disclaimer.vue'
import AiLoading from '../components/AiLoading.vue'
import ExportSheet from '../components/ExportSheet.vue'
import Icon from '../components/Icon.vue'

const care = useCare()
const router = useRouter()
const visitDate = ref(new Date().toLocaleDateString('sv-SE'))
const fmt = (iso: string) => new Date(iso).toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })

function markDone() {
  if (care.activeVisit) care.markVisited(care.activeVisit.id, true, visitDate.value)
}
function markUndone() {
  if (care.activeVisit) care.markVisited(care.activeVisit.id, false)
}

const confirmingDiscard = ref(false)
function discard() {
  care.discardSummary()
  router.push('/intake')
}
</script>

<template>
  <div class="stack">
    <AiLoading v-if="care.loading && !care.summary" :text="care.loading" />
    <template v-if="care.summary">
      <ExportSheet
        :file-base="`就醫前摘要-${care.pet.name}`"
        share-title="就醫前摘要"
        hint="存成圖片或 PDF，就醫時出示、傳給診所或列印。摘要已自動保存，隨時可回來開啟。"
      >
        <SummaryCard :pet="care.pet" :summary="care.summary" title="就醫前摘要" editable @update-questions="care.updateSummaryQuestions" />
      </ExportSheet>

      <section class="card visit stack">
        <div class="row between">
          <h3 class="section-title nomargin">就醫摘要紀錄</h3>
          <button class="link" @click="router.push('/records')">查看紀錄</button>
        </div>
        <p class="saved"><Icon name="check_circle" :size="18" fill /> 已自動存成就醫摘要紀錄</p>

        <template v-if="care.activeVisit?.status === '照護中'">
          <p class="done-note"><Icon name="event_available" :size="18" /> 已完成就醫・{{ fmt(care.activeVisit.date) }}</p>
          <button v-if="!care.activeVisit?.order" class="btn btn-primary" @click="router.push('/vet')"><Icon name="edit_note" :size="18" /> 輸入醫師醫囑</button>
          <button class="btn btn-ghost" @click="markUndone">標記為尚未就醫</button>
        </template>
        <template v-else-if="care.activeVisit?.status === '已完成'">
          <p class="done-note"><Icon name="task_alt" :size="18" /> 此次就醫已回診結案。</p>
        </template>
        <template v-else>
          <p class="muted small">實際就醫後按「完成就醫」，紀錄會註記為已就醫。</p>
          <label class="date">就醫日期<input v-model="visitDate" type="date" /></label>
          <button class="btn btn-primary" @click="markDone"><Icon name="event_available" :size="18" /> 完成就醫</button>
        </template>

        <div v-if="care.activeVisit?.status !== '照護中' && care.activeVisit?.status !== '已完成'" class="discard">
          <button v-if="!confirmingDiscard" class="discard-btn" @click="confirmingDiscard = true">
            <Icon name="undo" :size="16" /> 捨棄這份摘要
          </button>
          <div v-else class="discard-confirm">
            <p class="muted small">捨棄後，這份摘要與自動建立的紀錄會刪除；問診對話會保留，讓你回去調整後重新整理。</p>
            <div class="row2">
              <button class="btn btn-ghost" @click="confirmingDiscard = false">不要</button>
              <button class="btn btn-danger" @click="discard"><Icon name="delete" :size="16" /> 捨棄摘要</button>
            </div>
          </div>
        </div>
      </section>
    </template>
    <p v-else-if="!care.loading" class="muted">還沒有摘要。<RouterLink to="/intake">先完成 AI 問診</RouterLink></p>
    <Disclaimer />
  </div>
</template>

<style scoped>
.visit { background: var(--brand-100); box-shadow: none; }
.row.between { display: flex; align-items: center; justify-content: space-between; }
.nomargin { margin: 0; }
.small { font-size: 13px; }
.date { display: flex; flex-direction: column; gap: 4px; font-size: 13px; font-weight: 600; color: var(--neutral-700); }
.saved { display: flex; align-items: center; gap: 6px; font-weight: 700; color: var(--green); }
.done-note { display: flex; align-items: center; gap: 6px; font-weight: 700; color: var(--brand-600); }
.link { border: none; background: none; color: var(--primary); text-decoration: underline; cursor: pointer; font: inherit; font-size: 13px; }
.discard { margin-top: 2px; padding-top: 10px; border-top: 1px solid var(--brand-200); }
.discard-btn { display: inline-flex; align-items: center; gap: 5px; border: none; background: none; cursor: pointer; font: inherit; font-size: 13px; font-weight: 600; color: var(--neutral-500); padding: 4px 2px; }
.discard-btn:hover { color: var(--action); }
.discard-confirm { display: flex; flex-direction: column; gap: 10px; }
.discard-confirm .small { margin: 0; }
.row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.btn-danger { background: var(--action); color: #fff; }
.btn-danger:hover { background: var(--action-hover); }
</style>

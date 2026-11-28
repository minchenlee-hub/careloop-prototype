<script setup lang="ts">
import { ref, computed } from 'vue'
import { useCare } from '../stores/care'
import RecordRow from '../components/RecordRow.vue'
import Icon from '../components/Icon.vue'
import type { VisitRecord } from '../types'

const care = useCare()
const from = ref('')
const to = ref('')
const preset = ref<'all' | '3m' | 'year' | 'custom'>('all')

const iso = (d: Date) => d.toLocaleDateString('sv-SE') // yyyy-mm-dd（當地）

function setAll() { from.value = ''; to.value = ''; preset.value = 'all' }
function set3m() {
  const now = new Date(); const start = new Date(); start.setMonth(start.getMonth() - 3)
  from.value = iso(start); to.value = iso(now); preset.value = '3m'
}
function setYear() {
  const y = new Date().getFullYear()
  from.value = `${y}-01-01`; to.value = `${y}-12-31`; preset.value = 'year'
}
function onManual() { preset.value = 'custom' }

const filtered = computed(() =>
  care.petRecords.filter(r => {
    const d = r.date.slice(0, 10)
    if (from.value && d < from.value) return false
    if (to.value && d > to.value) return false
    return true
  }),
)
const hasFilter = computed(() => !!from.value || !!to.value)

// 合併「待就醫」摘要紀錄
const canSelect = (r: VisitRecord) => r.kind === '就醫' && r.status === '待就醫'
const pendingCount = computed(() => care.petRecords.filter(canSelect).length)
const selecting = ref(false)
const selected = ref<string[]>([])

function startMerge() { selecting.value = true; selected.value = [] }
function cancelMerge() { selecting.value = false; selected.value = [] }
function toggle(id: string) {
  const i = selected.value.indexOf(id)
  if (i === -1) selected.value.push(id)
  else selected.value.splice(i, 1)
}
function doMerge() {
  if (selected.value.length < 2) return
  care.mergeVisits([...selected.value])
  cancelMerge()
}

// 刪除單筆紀錄（左滑→確認）
const pendingDelete = ref<VisitRecord | null>(null)
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })
function askDelete(r: VisitRecord) { pendingDelete.value = r }
function confirmDelete() {
  if (pendingDelete.value) care.deleteVisit(pendingDelete.value.id)
  pendingDelete.value = null
}
</script>

<template>
  <div class="stack">
    <div class="intro-card">
      <Icon name="info" :size="20" class="intro-ic" />
      <p><span class="petname">{{ care.pet.name }}</span> 的就醫與回診摘要紀錄，由新到舊。點任一筆可看完整摘要並重新匯出。</p>
    </div>

    <section v-if="care.petRecords.length && !selecting" class="filter card stack">
      <div class="chips">
        <button :class="{ on: preset === 'all' }" @click="setAll">全部</button>
        <button :class="{ on: preset === '3m' }" @click="set3m">近 3 個月</button>
        <button :class="{ on: preset === 'year' }" @click="setYear">今年</button>
      </div>
      <div class="range">
        <label>起<input v-model="from" type="date" @change="onManual" /></label>
        <label>迄<input v-model="to" type="date" @change="onManual" /></label>
      </div>
      <p class="count muted">共 {{ filtered.length }} 筆<button v-if="hasFilter" class="clear" @click="setAll">清除篩選</button></p>
    </section>

    <button v-if="pendingCount >= 2 && !selecting" class="btn btn-ghost merge-start" @click="startMerge">
      <Icon name="merge" :size="18" /> 合併待就醫紀錄
    </button>
    <p v-if="selecting" class="muted pick-hint">勾選要合併的「待就醫」紀錄（至少 2 筆），合併後會取代成一筆。</p>

    <div v-if="filtered.length" class="timeline">
      <RecordRow
        v-for="r in filtered" :key="r.id" :record="r"
        :select-mode="selecting" :selectable="canSelect(r)" :selected="selected.includes(r.id)"
        @toggle="toggle(r.id)" @delete="askDelete(r)"
      />
    </div>

    <section v-else class="empty">
      <p class="muted">{{ care.petRecords.length ? '這段時間沒有摘要紀錄，換個範圍看看。' : '還沒有摘要紀錄。完成 AI 問診整理成就醫前摘要後，就會自動存成一筆。' }}</p>
    </section>

    <div v-if="selecting" class="merge-bar">
      <button class="btn btn-ghost" @click="cancelMerge">取消</button>
      <button class="btn btn-primary" :disabled="selected.length < 2" @click="doMerge">合併（{{ selected.length }}）</button>
    </div>

    <div v-if="pendingDelete" class="del-overlay" @click.self="pendingDelete = null">
      <div class="del-dialog">
        <p class="del-title"><Icon name="warning" :size="20" fill /> 刪除這筆紀錄？</p>
        <p class="del-sub">{{ pendingDelete.kind }}・{{ fmtDate(pendingDelete.date) }}<br>刪除後無法復原。</p>
        <div class="del-actions">
          <button class="btn btn-ghost" @click="pendingDelete = null">取消</button>
          <button class="btn btn-danger" @click="confirmDelete"><Icon name="delete" :size="18" /> 刪除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.intro-card {
  display: flex; align-items: flex-start; gap: 10px;
  background: var(--neutral-0); border-radius: var(--radius); padding: 14px;
  box-shadow: var(--shadow);
}
.intro-card .intro-ic { color: var(--brand-600); flex-shrink: 0; margin-top: 1px; }
.intro-card p { font-size: 14px; line-height: 1.6; color: var(--neutral-700); margin: 0; }
.intro-card .petname { color: var(--brand-600); font-weight: 700; }
.filter { gap: 12px; }
.chips { display: flex; gap: 8px; }
.chips button {
  flex: 1; padding: 8px; border-radius: 999px; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer;
  border: 1px solid var(--neutral-300); background: #fff; color: var(--neutral-700);
}
.chips button.on { border-color: var(--primary); background: var(--primary-soft); color: var(--primary); }
.range { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.range label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; font-weight: 600; color: var(--neutral-700); }
.count { display: flex; align-items: center; gap: 10px; font-size: 13px; margin: 0; }
.clear { border: none; background: none; color: var(--primary); text-decoration: underline; cursor: pointer; font: inherit; font-size: 13px; }
.merge-start { width: auto; align-self: flex-start; }
.pick-hint { font-size: 13px; }
.timeline { display: flex; flex-direction: column; gap: 12px; }
.empty {
  position: relative; width: 100%; min-height: 70vh; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
  text-align: center; color: var(--neutral-700);
  padding: 24px 28px;
}
.empty::before {
  content: ''; position: absolute; inset: 72px 0 0 0; z-index: 0;
  background: center top / cover no-repeat url('/empty-records.png');
  opacity: .3;
}
.empty .muted { position: relative; z-index: 1; width: 100%; text-align: center; font-size: 17px; font-weight: 600; line-height: 1.6; color: var(--neutral-700); }
.merge-bar { position: sticky; bottom: 0; display: grid; grid-template-columns: 1fr 2fr; gap: 10px; padding: 10px 0; background: var(--neutral-50); }
.del-overlay {
  position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 24px;
  background: rgba(46, 42, 38, .42);
}
.del-dialog {
  width: 100%; max-width: 320px; background: var(--neutral-0); border-radius: 20px; padding: 22px;
  display: flex; flex-direction: column; gap: 10px; box-shadow: 0 16px 48px rgba(46, 42, 38, .3);
}
.del-title { display: flex; align-items: center; gap: 8px; font-size: 17px; font-weight: 800; color: var(--neutral-900); margin: 0; }
.del-title .icon { color: var(--amber); }
.del-sub { font-size: 14px; line-height: 1.6; color: var(--neutral-700); margin: 0; }
.del-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 6px; }
.btn-danger { background: var(--action); color: #fff; }
.btn-danger:hover { background: var(--action-hover); }
</style>

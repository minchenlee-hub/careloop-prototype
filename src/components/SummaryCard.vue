<script setup lang="ts">
import { ref, watch } from 'vue'
import TriageBadge from './TriageBadge.vue'
import Icon from './Icon.vue'
import type { Pet, VisitSummary } from '../types'

const props = withDefaults(
  defineProps<{ pet: Pet; summary: VisitSummary; title: string; editable?: boolean }>(),
  { editable: false },
)
const emit = defineEmits<{ updateQuestions: [string[]] }>()

const fmt = (iso: string) => new Date(iso).toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })

// 「想問醫師的問題」編輯
const editing = ref(false)
const draft = ref<string[]>([])
watch(() => props.summary, () => { editing.value = false })

function startEdit() { draft.value = [...props.summary.questionsForVet]; editing.value = true }
function addQ() { draft.value.push('') }
function removeQ(i: number) { draft.value.splice(i, 1) }
function save() {
  emit('updateQuestions', draft.value.map(q => q.trim()).filter(Boolean))
  editing.value = false
}
</script>

<template>
  <article class="card card-medical summary">
    <header class="row">
      <div>
        <h2>{{ title }}</h2>
        <p class="muted">{{ pet.name }}・{{ pet.breed }}・{{ pet.ageYears }} 歲・{{ pet.sex }}・{{ pet.weightKg }} kg</p>
        <p class="muted">整理日期：{{ fmt(summary.createdAt) }}</p>
      </div>
    </header>
    <TriageBadge :light="summary.triageLight" />

    <section>
      <h3 class="section-title">主要狀況</h3>
      <p>{{ summary.chiefComplaint }}</p>
    </section>

    <section>
      <h3 class="section-title">時間線</h3>
      <ol class="timeline">
        <li v-for="(t, i) in summary.timeline" :key="i">
          <span class="when">{{ t.when }}</span>
          <span class="what">{{ t.what }}</span>
        </li>
      </ol>
    </section>

    <section>
      <h3 class="section-title">飲食與用藥</h3>
      <ul><li v-for="(d, i) in summary.dietAndMeds" :key="i">{{ d }}</li></ul>
    </section>

    <section v-if="summary.photoNotes.length">
      <h3 class="section-title">照片描述</h3>
      <ul><li v-for="(d, i) in summary.photoNotes" :key="i">{{ d }}</li></ul>
    </section>

    <section>
      <div class="q-head">
        <h3 class="section-title nomargin">飼主想請教獸醫的問題</h3>
        <button v-if="editable && !editing" class="q-edit" data-html2canvas-ignore @click="startEdit">
          <Icon name="edit" :size="14" /> 編輯
        </button>
      </div>
      <ul v-if="!editing && summary.questionsForVet.length"><li v-for="(d, i) in summary.questionsForVet" :key="i">{{ d }}</li></ul>
      <p v-else-if="!editing" class="muted small">（尚未列出問題{{ editable ? '，可按「編輯」新增' : '' }}）</p>

      <div v-if="editing" class="q-editor" data-html2canvas-ignore>
        <div v-for="i in draft.length" :key="i" class="q-row">
          <input v-model="draft[i - 1]" type="text" placeholder="輸入想問醫師的問題" @keydown.enter="e => { if (!(e as KeyboardEvent).isComposing) addQ() }" />
          <button class="q-del" aria-label="刪除" @click="removeQ(i - 1)"><Icon name="close" :size="16" /></button>
        </div>
        <button class="q-add" @click="addQ"><Icon name="add" :size="16" /> 新增問題</button>
        <div class="q-actions">
          <button class="btn btn-ghost" @click="editing = false">取消</button>
          <button class="btn btn-primary" @click="save">完成</button>
        </div>
      </div>
    </section>

    <section>
      <h3 class="section-title">過往病史</h3>
      <ul><li v-for="(d, i) in pet.history" :key="i">{{ d }}</li></ul>
    </section>
    <p class="muted foot">本摘要由 CareLoop 依飼主描述整理，內容未經獸醫確認。</p>
  </article>
</template>

<style scoped>
.summary { display: flex; flex-direction: column; gap: 16px; }
h2 { font-size: 18px; }
ul { margin: 0; padding-left: 20px; }
.timeline { list-style: none; margin: 0; padding: 0; border-left: 2px solid var(--brand-300); }
.timeline li { display: flex; flex-direction: column; padding: 0 0 10px 14px; position: relative; }
.timeline li::before {
  content: ''; position: absolute; left: -6px; top: 8px; width: 10px; height: 10px;
  border-radius: 50%; background: var(--brand-300);
}
.when { font-size: 13px; font-weight: 600; color: var(--brand-600); }
.what { white-space: pre-line; }
.foot { font-size: 12px; }
.nomargin { margin: 0; }
.small { font-size: 13px; }
.q-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.q-edit {
  display: inline-flex; align-items: center; gap: 3px; flex-shrink: 0;
  border: 1px solid var(--brand-300); background: #fff; border-radius: 999px; padding: 4px 10px;
  font: inherit; font-size: 12px; font-weight: 700; color: var(--brand-600); cursor: pointer;
}
.q-editor { display: flex; flex-direction: column; gap: 8px; margin-top: 4px; }
.q-row { display: flex; align-items: center; gap: 8px; }
.q-row input {
  flex: 1; min-width: 0; border: 1px solid var(--neutral-300); border-radius: 10px;
  padding: 10px 12px; font: inherit; font-size: 14px; background: #fff; color: var(--neutral-900);
}
.q-row input:focus { outline: none; border-color: var(--brand-300); }
.q-del { flex-shrink: 0; width: 34px; height: 34px; border: none; border-radius: 10px; background: var(--neutral-100); color: var(--neutral-700); cursor: pointer; display: grid; place-items: center; }
.q-del:hover { background: var(--red-soft); color: var(--red); }
.q-add {
  align-self: flex-start; display: inline-flex; align-items: center; gap: 4px;
  border: 1px dashed var(--brand-300); background: none; border-radius: 10px; padding: 8px 12px;
  font: inherit; font-size: 13px; font-weight: 600; color: var(--brand-600); cursor: pointer;
}
.q-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 2px; }
</style>

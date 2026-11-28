<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import TriageBadge from './TriageBadge.vue'
import Icon from './Icon.vue'
import type { VisitRecord } from '../types'

const props = withDefaults(
  defineProps<{ record: VisitRecord; selectMode?: boolean; selected?: boolean; selectable?: boolean; deletable?: boolean }>(),
  { deletable: true },
)
const emit = defineEmits<{ toggle: []; delete: [] }>()
const router = useRouter()
// 待就醫／待回診→顯示緊急分流燈號；照護中→已就醫處理；已完成→不顯示
const pending = computed(() => props.record.status === '待就醫' || props.record.status === '待回診')
const inCare = computed(() => props.record.status === '照護中')
const fmt = (iso: string) => new Date(iso).toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })

// 左滑顯示刪除鈕
const SWIPE = 88
const offset = ref(0)
const dragging = ref(false)
let startX = 0, startY = 0, startOffset = 0, horizontal = false, moved = false

// 進入／離開勾選模式時，收回任何已左滑露出的刪除鈕
watch(() => props.selectMode, () => { offset.value = 0 })

function onDown(e: PointerEvent) {
  if (props.selectMode || !props.deletable) return
  dragging.value = true; horizontal = false; moved = false
  startX = e.clientX; startY = e.clientY; startOffset = offset.value
  ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
}
function onMove(e: PointerEvent) {
  if (!dragging.value) return
  const dx = e.clientX - startX, dy = e.clientY - startY
  if (!horizontal) {
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 6) horizontal = true
    else if (Math.abs(dy) > 8) { dragging.value = false; return }
    else return
  }
  moved = true
  offset.value = Math.max(-SWIPE, Math.min(0, startOffset + dx))
}
function onUp() {
  if (!dragging.value) return
  dragging.value = false
  offset.value = offset.value < -SWIPE / 2 ? -SWIPE : 0
}

function onClick() {
  if (moved) { moved = false; return }
  if (offset.value < 0) { offset.value = 0; return }
  if (props.selectMode) {
    if (props.selectable) emit('toggle')
  } else {
    router.push(`/records/${props.record.id}`)
  }
}
function onDelete() {
  offset.value = 0
  emit('delete')
}
</script>

<template>
  <div class="rec-wrap">
    <button v-if="!selectMode && deletable" class="rec-del" :class="{ show: offset < 0 }" tabindex="-1" @click="onDelete">
      <Icon name="delete" :size="20" /> 刪除
    </button>
    <button
      class="rec" :class="{ sel: selectMode, dim: selectMode && !selectable, picked: selected, dragging }"
      :style="{ transform: `translateX(${offset}px)` }"
      @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp"
      @click="onClick"
    >
      <span v-if="selectMode && selectable" class="check" :class="{ on: selected }">
        <Icon v-if="selected" name="check" :size="15" />
      </span>
      <span class="line">
        <span class="kind" :class="record.kind === '回診' ? 'recheck' : ''">{{ record.kind }}</span>
        <span class="date">{{ fmt(record.date) }}</span>
        <span class="status" :class="record.status === '已完成' ? 'done' : record.status === '照護中' ? 'care' : ''">{{ record.status }}</span>
      </span>
      <span class="cc">{{ record.summary.chiefComplaint }}</span>
      <span class="foot">
        <TriageBadge v-if="pending" :light="record.summary.triageLight" />
        <span v-else-if="inCare" class="resolved"><Icon name="task_alt" :size="15" /> 已就醫處理</span>
        <span v-if="record.order" class="has-order"><Icon name="prescriptions" :size="14" /> 含醫囑</span>
        <Icon name="chevron_right" :size="20" class="go" />
      </span>
    </button>
  </div>
</template>

<style scoped>
.rec-wrap { position: relative; border-radius: var(--radius); overflow: hidden; }
.rec-del {
  position: absolute; top: 0; right: 0; bottom: 0; width: 88px; z-index: 0;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
  border: none; cursor: pointer; font: inherit; font-size: 13px; font-weight: 700;
  color: #fff; background: var(--action);
}
.rec {
  position: relative; z-index: 1;
  display: flex; flex-direction: column; gap: 8px; width: 100%; text-align: left;
  border: 2px solid transparent; background: var(--neutral-0); border-radius: var(--radius); padding: 14px;
  box-shadow: var(--shadow); cursor: pointer; font: inherit;
  touch-action: pan-y;
}
.rec:not(.dragging) { transition: transform .22s ease; }
.rec.picked { border-color: var(--action); }
.rec.dim { opacity: .45; cursor: default; }
.rec.sel .go { display: none; }
/* 勾選模式下讓狀態 tag 往左退，避免被右上角的勾選圈蓋到 */
.rec.sel .line { padding-right: 32px; }
.check {
  position: absolute; top: 12px; right: 12px; width: 24px; height: 24px; border-radius: 50%;
  border: 2px solid var(--neutral-300); background: #fff; display: grid; place-items: center; color: #fff;
}
.check.on { background: var(--action); border-color: var(--action); }
.line { display: flex; align-items: center; gap: 8px; }
.kind { font-size: 12px; font-weight: 700; color: #fff; background: var(--primary); padding: 2px 10px; border-radius: 999px; }
.kind.recheck { background: var(--brand-600); }
.date { font-size: 13px; color: var(--neutral-700); font-weight: 600; }
.status { margin-left: auto; font-size: 12px; font-weight: 700; color: var(--amber); background: var(--amber-soft); padding: 2px 10px; border-radius: 999px; }
.status.care { color: var(--brand-600); background: var(--brand-200); }
.status.done { color: var(--green); background: var(--green-soft); }
.cc { font-size: 14px; color: var(--neutral-900); line-height: 1.5; }
.foot { display: flex; align-items: center; gap: 10px; }
.resolved { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 600; color: var(--green); background: var(--green-soft); padding: 4px 10px; border-radius: 999px; }
.has-order { display: inline-flex; align-items: center; gap: 3px; font-size: 12px; color: var(--brand-600); font-weight: 600; }
.go { color: var(--neutral-300); margin-left: auto; }
</style>

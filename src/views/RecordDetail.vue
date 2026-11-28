<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCare } from '../stores/care'
import SummaryCard from '../components/SummaryCard.vue'
import ExportSheet from '../components/ExportSheet.vue'
import Disclaimer from '../components/Disclaimer.vue'
import Icon from '../components/Icon.vue'

const care = useCare()
const route = useRoute()
const router = useRouter()
const record = computed(() => care.records.find(r => r.id === String(route.params.id)))
const fmt = (iso: string) => new Date(iso).toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })

function toggleVisited() {
  if (record.value) care.markVisited(record.value.id, record.value.status === '待就醫')
}

const confirmingDelete = ref(false)
function doDelete() {
  if (!record.value) return
  care.deleteVisit(record.value.id)
  router.push('/records')
}
</script>

<template>
  <div v-if="record" class="stack">
    <div class="meta">
      <span class="kind" :class="record.kind === '回診' ? 'recheck' : ''">{{ record.kind }}</span>
      <span>{{ fmt(record.date) }}</span>
      <span class="status" :class="record.status === '已完成' ? 'done' : ''">{{ record.status }}</span>
    </div>

    <ExportSheet
      :file-base="`${record.kind}摘要-${care.pet.name}-${record.date.slice(0, 10)}`"
      :share-title="`${record.kind}摘要`"
      hint="這是封存的紀錄，可重新存成圖片／PDF 提供給診所。"
    >
      <SummaryCard :pet="record.petSnapshot ?? care.pet" :summary="record.summary" :title="`${record.kind}前摘要`" />
    </ExportSheet>

    <section v-if="record.order" class="card card-medical stack">
      <h3 class="section-title">當次醫囑（{{ record.order.vetName }}・{{ record.order.clinic }}）</h3>
      <pre class="order">{{ record.order.text }}</pre>
      <ul class="clean nums">
        <li>指定飼料：{{ record.order.newFood.name }}</li>
        <li>皮下輸液：每日 {{ record.order.fluidMl }} ml</li>
        <li>換食天數：{{ record.order.transitionDays }} 天</li>
        <li>回診：{{ record.order.recheckInDays }} 天後</li>
      </ul>
    </section>
    <section v-else class="card stack">
      <p class="muted">這筆紀錄還沒有醫師醫囑。看完醫生後，把醫師的指示輸入進來，就會轉成白話版與照護計畫，並掛到這筆紀錄。</p>
      <button v-if="record.status !== '已完成'" class="btn btn-primary" @click="router.push('/vet')">
        <Icon name="edit_note" :size="18" /> 輸入醫師醫囑
      </button>
    </section>

    <section v-if="record.kind === '就醫' && record.status !== '已完成'" class="card stack mark">
      <h3 class="section-title nomargin">是否完成就醫</h3>
      <p v-if="record.status === '照護中'" class="done-note"><Icon name="check_circle" :size="18" fill /> 已就醫・{{ fmt(record.date) }}</p>
      <p v-else class="muted small">這筆尚未就醫。實際就醫後標記一下，紀錄會註記為已就醫。</p>
      <button class="btn btn-ghost" @click="toggleVisited">
        {{ record.status === '照護中' ? '標記為尚未就醫' : '標記為已就醫' }}
      </button>
    </section>

    <Disclaimer />

    <section class="del-zone">
      <button v-if="!confirmingDelete" class="del-btn" @click="confirmingDelete = true">
        <Icon name="delete" :size="18" /> 刪除這筆紀錄
      </button>
      <div v-else class="del-confirm card stack">
        <p class="del-ask"><Icon name="warning" :size="18" fill /> 確定刪除這筆紀錄？刪除後無法復原。</p>
        <div class="del-actions">
          <button class="btn btn-ghost" @click="confirmingDelete = false">取消</button>
          <button class="btn btn-danger" @click="doDelete"><Icon name="delete" :size="18" /> 刪除</button>
        </div>
      </div>
    </section>
  </div>
  <p v-else class="muted">找不到這筆紀錄。</p>
</template>

<style scoped>
.meta { display: flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 600; color: var(--neutral-700); }
.kind { font-size: 12px; font-weight: 700; color: #fff; background: var(--primary); padding: 2px 10px; border-radius: 999px; }
.kind.recheck { background: var(--brand-600); }
.status { font-size: 12px; font-weight: 700; color: var(--amber); background: var(--amber-soft); padding: 2px 10px; border-radius: 999px; }
.status.done { color: var(--green); background: var(--green-soft); }
.order { white-space: pre-wrap; font: inherit; font-size: 14px; color: var(--neutral-700); margin: 0; }
.nums { display: flex; flex-direction: column; gap: 4px; font-size: 14px; }
.nomargin { margin: 0; }
.small { font-size: 13px; }
.done-note { display: flex; align-items: center; gap: 6px; font-weight: 700; color: var(--brand-600); }
.mark { background: var(--brand-100); box-shadow: none; }
.del-zone { margin-top: 4px; display: flex; justify-content: center; }
.del-btn {
  display: inline-flex; align-items: center; gap: 6px;
  border: none; background: none; cursor: pointer; font: inherit; font-size: 14px; font-weight: 600;
  color: var(--neutral-500); padding: 8px 12px;
}
.del-btn:hover { color: var(--action); }
.del-confirm { width: 100%; background: var(--amber-soft); box-shadow: none; }
.del-ask { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; color: var(--neutral-900); margin: 0; }
.del-ask .icon { color: var(--amber); }
.del-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.btn-danger { background: var(--action); color: #fff; }
.btn-danger:hover { background: var(--action-hover); }
</style>

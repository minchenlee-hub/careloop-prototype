<script setup lang="ts">
import { ref } from 'vue'
import Icon from './Icon.vue'
import { saveAsImage, saveAsPdf, shareImage } from '../utils/exportSheet'

const props = defineProps<{ fileBase: string; shareTitle: string; hint?: string }>()

const sheet = ref<HTMLElement>()
const busy = ref('')
const canShare = typeof navigator !== 'undefined' && 'canShare' in navigator

async function run(kind: 'image' | 'pdf' | 'share') {
  if (!sheet.value || busy.value) return
  busy.value = kind
  try {
    if (kind === 'image') await saveAsImage(sheet.value, props.fileBase)
    else if (kind === 'pdf') await saveAsPdf(sheet.value, props.fileBase)
    else await shareImage(sheet.value, props.fileBase, props.shareTitle)
  } finally {
    busy.value = ''
  }
}
</script>

<template>
  <div class="export-wrap">
    <div ref="sheet"><slot /></div>

    <section class="card export stack">
      <h3 class="section-title nomargin">提供給診所</h3>
      <p class="muted small">{{ hint ?? '存成圖片或 PDF，就醫時出示、傳給診所或列印。' }}</p>
      <div class="actions">
        <button class="btn btn-ghost" :disabled="!!busy" @click="run('image')">
          <Icon name="image" :size="18" /> {{ busy === 'image' ? '產生中…' : '存成圖片' }}
        </button>
        <button class="btn btn-ghost" :disabled="!!busy" @click="run('pdf')">
          <Icon name="picture_as_pdf" :size="18" /> {{ busy === 'pdf' ? '產生中…' : '存成 PDF' }}
        </button>
      </div>
      <button v-if="canShare" class="btn btn-primary" :disabled="!!busy" @click="run('share')">
        <Icon name="ios_share" :size="18" /> {{ busy === 'share' ? '準備中…' : '傳給診所' }}
      </button>
    </section>
  </div>
</template>

<style scoped>
.export-wrap { display: flex; flex-direction: column; gap: 12px; }
.export { background: var(--brand-100); box-shadow: none; }
.nomargin { margin: 0; }
.small { font-size: 13px; }
.actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.actions .btn { width: 100%; background: #fff; }
</style>

<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useCare } from '../stores/care'
import { sampleOpening } from '../data/xiaoju'
import AiLoading from '../components/AiLoading.vue'
import Icon from '../components/Icon.vue'

const care = useCare()
const router = useRouter()
const draft = ref('')
const list = ref<HTMLElement>()
const fileInput = ref<HTMLInputElement>()

onMounted(() => care.startIntake())

watch(() => care.chat.length, async () => {
  await nextTick()
  list.value?.scrollTo({ top: list.value.scrollHeight, behavior: 'smooth' })
})

async function send() {
  const text = draft.value.trim()
  if (!text || care.loading) return
  draft.value = ''
  await care.sendOwnerMessage(text)
  if (care.triage?.light === 'red') router.push('/triage')
}

// Enter 送出，但在輸入法（注音／拼音）組字中時不觸發，避免送出後殘留未完成的字
function onEnter(e: KeyboardEvent) {
  if (e.isComposing) return
  e.preventDefault()
  send()
}

function useSample() {
  if (!care.chat.some(m => m.role === 'owner')) draft.value = sampleOpening(care.pet.name)
}

async function onFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (f) await care.sendPhoto(f)
  if (fileInput.value) fileInput.value.value = ''
}

async function done() {
  await care.finishIntake()
  router.push('/triage')
}
</script>

<template>
  <div class="intake">
    <div ref="list" class="chat">
      <div v-for="(m, i) in care.chat" :key="i" class="msg" :class="m.role">
        <span v-if="m.role === 'ai'" class="who">CareLoop AI</span>
        <img v-if="m.photoUrl && m.photoUrl !== 'saved'" :src="m.photoUrl" alt="飼主上傳的照片" />
        <p>{{ m.text }}</p>
      </div>
      <AiLoading v-if="care.loading" :text="care.loading" />
    </div>

    <div class="composer">
      <button v-if="!care.chat.some(m => m.role === 'owner')" class="sample" @click="useSample">帶入示範描述</button>
      <div class="row">
        <button class="icon-btn" aria-label="上傳照片" @click="fileInput?.click()"><Icon name="photo_camera" :size="22" /></button>
        <input ref="fileInput" type="file" accept="image/*" hidden @change="onFile" />
        <textarea v-model="draft" rows="2" placeholder="用你自己的話描述…" @keydown.enter.exact="onEnter" />
        <button class="btn btn-primary send" :disabled="!draft.trim() || !!care.loading" @click="send">送出</button>
      </div>
      <button
        class="btn btn-ghost finish"
        :disabled="!care.chat.some(m => m.role === 'owner') || !!care.loading"
        @click="done"
      >{{ care.intakeDone ? '看就醫建議' : '先整理到這裡' }}</button>
    </div>
  </div>
</template>

<style scoped>
.intake { display: flex; flex-direction: column; gap: 12px; height: calc(100vh - 190px); }
.chat { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding-bottom: 8px; }
.msg { max-width: 85%; padding: 10px 14px; border-radius: 16px; }
.msg.ai { background: #fff; align-self: flex-start; border-bottom-left-radius: 4px; box-shadow: var(--shadow); }
.msg.owner { background: var(--brand-200); align-self: flex-end; border-bottom-right-radius: 4px; }
.msg img { width: 100%; border-radius: 10px; margin-bottom: 6px; display: block; }
.who { font-size: 12px; font-weight: 700; color: var(--brand-600); }
.composer { display: flex; flex-direction: column; gap: 8px; }
.composer textarea { resize: none; }
.icon-btn { border: none; background: #fff; border-radius: 50%; width: 42px; height: 42px; display: grid; place-items: center; color: var(--brand-600); cursor: pointer; flex-shrink: 0; box-shadow: var(--shadow-soft); }
.send { width: auto; flex-shrink: 0; }
.finish { width: 100%; }
.finish:disabled { opacity: .4; cursor: not-allowed; }
.sample { align-self: flex-start; border: 1px dashed var(--brand-300); background: transparent; color: var(--brand-600); border-radius: 999px; padding: 4px 12px; font: inherit; font-size: 13px; cursor: pointer; }
</style>

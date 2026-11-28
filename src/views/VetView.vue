<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useCare } from '../stores/care'
import SummaryCard from '../components/SummaryCard.vue'
import AiLoading from '../components/AiLoading.vue'

const care = useCare()
const router = useRouter()

async function confirm() {
  await care.confirmOrder()
  router.push('/order')
}
</script>

<template>
  <div class="stack">
    <p class="muted">看完醫生後，把醫師的醫囑／指示輸入這裡（可照診所的單子打字，或對照你拍的照片）。CareLoop 會幫你轉成白話版與照護計畫。數值請照醫師填寫，CareLoop 不會自行判斷。</p>

    <section class="card stack">
      <h3 class="section-title">看診資訊</h3>
      <div class="grid">
        <label>看診醫師<input v-model="care.order.vetName" type="text" placeholder="例如：王醫師" /></label>
        <label>動物醫院<input v-model="care.order.clinic" type="text" placeholder="例如：示範動物醫院" /></label>
      </div>
    </section>

    <section class="card stack">
      <h3 class="section-title">醫師醫囑（照醫師的指示填寫）</h3>
      <label>醫囑內容<textarea v-model="care.order.text" rows="7" /></label>
      <div class="grid">
        <label>指定飼料<input v-model="care.order.newFood.name" type="text" /></label>
        <label>飼料熱量（kcal/g）<input v-model.number="care.order.newFood.kcalPerGram" type="number" step="0.1" min="0.1" /></label>
        <label>熱量係數（× RER）<input v-model.number="care.order.energyFactor" type="number" step="0.1" min="0.1" /></label>
        <label>換食天數<input v-model.number="care.order.transitionDays" type="number" min="1" step="1" /></label>
        <label>每日皮下輸液（ml）<input v-model.number="care.order.fluidMl" type="number" /></label>
        <label>幾天後回診<input v-model.number="care.order.recheckInDays" type="number" /></label>
      </div>
      <p class="muted">儲存後，AI 會把醫囑改寫成白話版與照護計畫，內容不會超出你填的範圍。</p>
      <AiLoading v-if="care.loading" :text="care.loading" />
      <button class="btn btn-primary" :disabled="!!care.loading" @click="confirm">儲存醫囑並轉成白話版</button>
    </section>

    <details class="card">
      <summary>你的就醫前摘要（參考）</summary>
      <SummaryCard v-if="care.summary" :pet="care.pet" :summary="care.summary" title="就醫前摘要" class="inner" />
      <p v-else class="muted">（這隻毛孩目前沒有就醫前摘要）</p>
    </details>
  </div>
</template>

<style scoped>
summary { font-weight: 600; cursor: pointer; }
.inner { margin-top: 12px; }
label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; font-weight: 600; color: var(--neutral-700); }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
</style>

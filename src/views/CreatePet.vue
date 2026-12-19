<script setup lang="ts">
import { reactive, ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCare } from '../stores/care'
import { ai } from '../services/ai'
import { xiaoju } from '../data/xiaoju'
import Icon from '../components/Icon.vue'
import type { Pet, Species } from '../types'

const care = useCare()
const route = useRoute()
const router = useRouter()

// 編輯模式：路由為 /pet/:id/edit
const editId = computed(() => (route.name === 'edit' ? String(route.params.id) : null))
const isEdit = computed(() => editId.value !== null)

const photoInput = ref<HTMLInputElement>()

const form = reactive({
  name: '',
  breed: '',
  breedOther: '',
  ageYears: null as number | null,
  sex: '',
  weightKg: null as number | null,
  foodName: '',
  foodKcal: 3.7,
  history: '',
  photo: '' as string,
})

// 品種下拉（依物種分組）；分組本身就代表物種，選到清單品種即可直接對應物種
const BREED_GROUPS: { label: string; species: Species; items: string[] }[] = [
  { label: '貓', species: 'cat', items: ['米克斯貓', '橘貓', '美國短毛貓', '英國短毛貓', '布偶貓', '波斯貓', '緬因貓'] },
  { label: '犬', species: 'dog', items: ['米克斯犬', '柴犬', '柯基', '貴賓犬', '黃金獵犬', '拉布拉多', '博美', '臘腸犬'] },
  { label: '鼠', species: 'rodent', items: ['黃金鼠', '天竺鼠', '倉鼠', '龍貓'] },
  { label: '兔', species: 'rabbit', items: ['垂耳兔', '道奇兔', '獅子兔'] },
  { label: '鳥', species: 'bird', items: ['虎皮鸚鵡', '玄鳳鸚鵡', '文鳥'] },
]
const allBreeds = BREED_GROUPS.flatMap(g => g.items)
// 已知品種 → 物種對照：從清單選到的品種不需呼叫 AI
const breedToSpecies = new Map<string, Species>(
  BREED_GROUPS.flatMap(g => g.items.map(b => [b, g.species] as const)),
)
const effectiveBreed = () => (form.breed === '__other__' ? form.breedOther.trim() : form.breed)

/** 把選到的照片縮圖成較小的 data URL，方便存進 localStorage */
function fileToDataUrl(file: File, max = 480): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    const img = new Image()
    reader.onload = () => { img.src = reader.result as string }
    reader.onerror = reject
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const w = Math.round(img.width * scale)
      const h = Math.round(img.height * scale)
      const canvas = document.createElement('canvas')
      canvas.width = w; canvas.height = h
      canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = reject
    reader.readAsDataURL(file)
  })
}

async function onPhoto(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (f) form.photo = await fileToDataUrl(f)
  if (photoInput.value) photoInput.value.value = ''
}
function removePhoto() { form.photo = '' }

// 編輯時把既有資料帶入表單
if (editId.value) {
  const p = care.pets.find(x => x.id === editId.value)
  if (p) {
    form.name = p.name
    if (allBreeds.includes(p.breed)) { form.breed = p.breed }
    else { form.breed = '__other__'; form.breedOther = p.breed }
    form.ageYears = p.ageYears
    form.sex = p.sex
    form.weightKg = p.weightKg
    form.foodName = p.currentFood.name
    form.foodKcal = p.currentFood.kcalPerGram
    form.history = p.history.join('\n')
    form.photo = p.photo ?? ''
  }
}

// 頭像統一使用 Material Symbols 的 pets 圖示
const avatar = 'pets'
const saving = ref(false)
const confirmDel = ref(false)
const canSubmit = computed(() => form.name.trim() !== '' && !!form.weightKg)

function removePet() {
  if (editId.value) care.deletePet(editId.value)
  router.push('/pets')
}

// 帶入示範角色「小橘」，方便快速體驗 / 錄影
function fillDemo() {
  form.name = xiaoju.name
  form.breed = '橘貓'
  form.ageYears = xiaoju.ageYears
  form.sex = xiaoju.sex
  form.weightKg = xiaoju.weightKg
  form.foodName = xiaoju.currentFood.name
  form.foodKcal = xiaoju.currentFood.kcalPerGram
  form.history = xiaoju.history.join('\n')
}

async function submit() {
  if (!canSubmit.value || saving.value) return
  saving.value = true
  let breed = effectiveBreed()
  // 品種與物種判斷：
  // 1) 從清單選到的已知品種 → 直接用分組物種（不呼叫 AI）
  // 2) 「其他」自行輸入的品種文字 → 用文字判物種
  // 3) 沒選品種但有上傳照片 → 由 AI 依照片辨識品種＋物種（例如「虎斑貓」＋貓）
  // 4) 都沒有 → 未分類（null），不用名字猜
  let species: Species | null = null
  if (breedToSpecies.has(form.breed)) {
    species = breedToSpecies.get(form.breed)!
  } else if (breed) {
    species = await ai.classifySpecies(breed)
  } else if (form.photo) {
    const identity = await ai.identifyFromPhoto(form.photo)
    if (identity) { breed = identity.breed; species = identity.species }
  }
  const pet: Omit<Pet, 'id'> = {
    name: form.name.trim(),
    species,
    breed: breed || '米克斯',
    ageYears: form.ageYears ?? 0,
    sex: form.sex.trim() || '未填寫',
    weightKg: form.weightKg ?? 0,
    history: form.history.split('\n').map(h => h.trim()).filter(Boolean),
    currentFood: { name: form.foodName.trim() || '一般乾糧', kcalPerGram: form.foodKcal || 3.7 },
    avatar,
    photo: form.photo || undefined,
  }
  if (editId.value) {
    care.updatePet(editId.value, pet)
  } else {
    care.selectPet(care.addPet(pet))
  }
  saving.value = false
  router.push('/')
}
</script>

<template>
  <div class="stack">
    <section class="card hero-sm">
      <div class="blob" aria-hidden="true" />
      <button type="button" class="avatar" :aria-label="form.photo ? '更換照片' : '上傳照片'" @click="photoInput?.click()">
        <img v-if="form.photo" :src="form.photo" alt="毛孩照片" />
        <Icon v-else :name="avatar" :size="34" fill />
        <span class="cam"><Icon name="photo_camera" :size="14" /></span>
      </button>
      <input ref="photoInput" type="file" accept="image/*" hidden @change="onPhoto" />
      <div class="hero-text">
        <h2>{{ isEdit ? '編輯毛孩資料' : '建立毛孩檔案' }}</h2>
        <p class="muted">{{ form.photo ? '點頭像可更換照片。' : '點頭像上傳毛孩照片（可選）。' }}</p>
        <button v-if="form.photo" type="button" class="link remove" @click="removePhoto">移除照片</button>
      </div>
    </section>

    <button v-if="!isEdit" class="btn btn-ghost" @click="fillDemo">帶入示範資料（小橘）</button>

    <section class="card stack">
      <label>
        <span class="lbl"><span class="req">*</span> 名字</span>
        <input v-model="form.name" type="text" placeholder="例如：小橘" />
      </label>
      <label>品種
        <select v-model="form.breed">
          <option value="" disabled>請選擇品種</option>
          <optgroup v-for="g in BREED_GROUPS" :key="g.label" :label="g.label">
            <option v-for="b in g.items" :key="b" :value="b">{{ b }}</option>
          </optgroup>
          <option value="__other__">其他（自行輸入）</option>
        </select>
      </label>
      <label v-if="form.breed === '__other__'">自行輸入品種
        <input v-model="form.breedOther" type="text" placeholder="例如：米克斯橘貓" />
      </label>
      <p class="muted hint">沒選品種也沒關係：有上傳照片時，送出後 AI 會依照片辨識品種（例如虎斑貓）與物種；都沒有則先列為未分類。</p>
      <div class="grid">
        <label>年齡（歲）<input v-model.number="form.ageYears" type="number" min="0" placeholder="13" /></label>
        <label><span class="lbl"><span class="req">*</span> 體重(kg)</span><input v-model.number="form.weightKg" type="number" step="0.1" min="0" placeholder="4.2" /></label>
      </div>
      <label>性別<input v-model="form.sex" type="text" placeholder="公・已結紮" /></label>
    </section>

    <section class="card stack">
      <h3 class="section-title nomargin">病史（每行一筆，可留白）</h3>
      <textarea v-model="form.history" rows="3" placeholder="2025/10 健檢：腎指數偏高，醫師建議追蹤&#10;每年施打疫苗" />
    </section>

    <section class="card stack">
      <h3 class="section-title nomargin">目前飲食</h3>
      <p class="muted small">請填寫毛孩目前實際吃的飼料，照護計算的份量會以此為準。</p>
      <div class="grid">
        <label>飼料名稱<input v-model="form.foodName" type="text" placeholder="一般成貓乾糧" /></label>
        <label>熱量（kcal/g）<input v-model.number="form.foodKcal" type="number" step="0.1" min="0" /></label>
      </div>
      <p class="muted hint">熱量通常印在飼料包裝的營養標示上；不確定可先留預設值，之後再更新。</p>
    </section>

    <template v-if="isEdit">
      <div v-if="!confirmDel" class="edit-actions">
        <button class="btn btn-ghost del" @click="confirmDel = true"><Icon name="delete" :size="18" /> 刪除</button>
        <button class="btn btn-primary save" :disabled="!canSubmit || saving" @click="submit">{{ saving ? 'AI 判斷物種中…' : '儲存變更' }}</button>
      </div>
      <section v-else class="card danger stack">
        <p class="muted small">確定要刪除「{{ form.name || '這隻毛孩' }}」嗎？連同牠的摘要紀錄都會刪除，無法復原。</p>
        <div class="row2">
          <button class="btn btn-ghost" @click="confirmDel = false">取消</button>
          <button class="btn btn-danger" @click="removePet">確定刪除</button>
        </div>
      </section>
    </template>
    <button v-else class="btn btn-primary big" :disabled="!canSubmit || saving" @click="submit">
      {{ saving ? 'AI 判斷物種中…' : '建立檔案並開始' }}
    </button>
  </div>
</template>

<style scoped>
.hero-sm { position: relative; overflow: hidden; display: flex; gap: 14px; align-items: center; background: linear-gradient(135deg, #fff, var(--brand-100)); }
.blob { position: absolute; width: 150px; height: 150px; right: -40px; top: -50px; border-radius: 50%; background: var(--brand-200); opacity: .5; }
.avatar { position: relative; width: 64px; height: 64px; border-radius: 50%; background: var(--brand-200); color: var(--brand-600); display: grid; place-items: center; flex-shrink: 0; border: none; cursor: pointer; padding: 0; overflow: visible; }
.avatar img { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; }
.cam { position: absolute; right: -2px; bottom: -2px; width: 24px; height: 24px; border-radius: 50%; background: var(--primary); color: #fff; display: grid; place-items: center; box-shadow: 0 0 0 2px #fff; }
.remove { border: none; background: none; padding: 0; cursor: pointer; font: inherit; color: var(--primary); font-size: 12px; text-decoration: underline; margin-top: 4px; }
.hero-text { position: relative; }
h2 { font-size: 21px; }
label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; font-weight: 600; color: var(--neutral-700); }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.req { color: var(--primary); }
.nomargin { margin: 0; }
.small { font-size: 13px; }
.hint { font-size: 12px; }
.edit-actions { display: flex; gap: 10px; }
.edit-actions .del { flex: 0 0 auto; width: auto; color: var(--neutral-500); border-color: var(--neutral-300); padding: 14px 18px; }
.edit-actions .save { flex: 1; padding: 16px; font-size: 17px; }
.danger { background: transparent; box-shadow: none; border: 1px dashed var(--neutral-300); }
.small { font-size: 13px; }
.row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.btn-danger { background: var(--red); color: #fff; width: 100%; }
.big { padding: 16px; font-size: 17px; margin-top: 4px; }
</style>

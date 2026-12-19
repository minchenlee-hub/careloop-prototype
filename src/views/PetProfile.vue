<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useCare } from '../stores/care'
import type { Species } from '../types'
import Icon from '../components/Icon.vue'
import RecordRow from '../components/RecordRow.vue'

const care = useCare()
const router = useRouter()

const pending = computed(() => care.petRecords.some(r => r.status === '待就醫'))
const careDays = computed(() => care.logs.length)

// 依物種給首頁 Hero 卡片不同的底圖（只換底圖，不改配色）。未提供者維持原本漸層。
const SPECIES_BG: Partial<Record<Species, string>> = {
  cat: '/hero-cat.png',
  dog: '/hero-dog.png',
  rabbit: '/hero-rabbit.png',
  rodent: '/hero-rodent.jpg',
  bird: '/hero-bird.jpg',
  other: '/hero-other.jpg',
}
const heroBg = computed(() => (care.pet.species ? SPECIES_BG[care.pet.species] ?? '' : ''))

// 屬性標籤（對應參考圖的 chips，內容換成毛孩照護資訊）
const chips = computed(() => [
  { icon: 'pets', text: care.pet.breed || '米克斯' },
  { icon: 'cake', text: `${care.pet.ageYears} 歲` },
  { icon: 'monitor_weight', text: `${care.pet.weightKg} kg` },
  { icon: 'wc', text: care.pet.sex || '未填寫' },
  { icon: 'restaurant', text: care.pet.currentFood.name || '一般乾糧' },
])
</script>

<template>
  <div class="stack home">
    <!-- Hero：大頭像 + 狀態徽章 + 名字；依物種可換底圖 -->
    <section class="hero" :class="{ 'has-bg': heroBg }" :style="heroBg ? { backgroundImage: `url('${heroBg}')` } : {}">
      <svg v-if="!heroBg" class="doodle" viewBox="0 0 160 60" fill="none" aria-hidden="true">
        <path d="M8 44 Q 24 20 40 40 T 74 36 T 108 34" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
        <path d="M120 16 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 z" fill="currentColor" stroke="none" />
      </svg>

      <div class="badges-top">
        <span class="hbadge"><Icon name="local_fire_department" :size="16" fill /> {{ careDays }} 天</span>
        <span class="hbadge" :class="pending ? 'warn' : 'ok'">
          <Icon :name="pending ? 'priority_high' : 'favorite'" :size="16" fill />
          {{ pending ? '待就醫' : '狀態良好' }}
        </span>
      </div>

      <div class="mascot-area">
        <span class="blob" />
        <button class="mascot-btn" :aria-label="care.pet.photo ? '更換照片' : '上傳照片'"
          @click="router.push(`/pet/${care.pet.id}/edit`)">
          <img v-if="care.pet.photo" :src="care.pet.photo" alt="毛孩照片" class="photo" />
          <span v-else class="mascot">
            <Icon :name="care.pet.avatar" :size="78" fill />
            <span class="add-photo"><Icon name="add_a_photo" :size="16" /></span>
          </span>
        </button>
      </div>

      <div class="hero-foot">
        <button class="pet-name" @click="router.push(`/pet/${care.pet.id}/edit`)">
          {{ care.pet.name }} <Icon name="edit" :size="15" class="pencil" />
        </button>
      </div>
    </section>

    <!-- 屬性標籤列 -->
    <section class="chips">
      <span v-for="(c, i) in chips" :key="i" class="chip">
        <Icon :name="c.icon" :size="16" /> {{ c.text }}
      </span>
    </section>

    <!-- 底部主要行動（對應參考圖的雙按鈕） -->
    <div class="actions">
      <button class="btn act-ghost" @click="router.push('/plan')">
        <Icon name="medical_services" :size="18" fill /> 照護計畫
      </button>
      <button class="btn act-primary" @click="care.startConsult(); router.push('/intake')">
        <Icon name="forum" :size="18" fill /> 我覺得怪怪的
      </button>
    </div>

    <!-- 病史 -->
    <section class="card card-medical">
      <h3 class="section-title">病史</h3>
      <ul v-if="care.pet.history.length"><li v-for="(h, i) in care.pet.history" :key="i">{{ h }}</li></ul>
      <p v-else class="muted">尚未填寫病史。</p>
    </section>

    <!-- 最近紀錄 -->
    <section class="records-sec">
      <div class="row between head">
        <h3 class="section-title nomargin">最近摘要紀錄</h3>
        <button v-if="care.petRecords.length" class="viewall" @click="router.push('/records')">查看全部 <Icon name="chevron_right" :size="16" /></button>
      </div>
      <div v-if="care.petRecords.length" class="rec-list">
        <RecordRow v-for="r in care.petRecords.slice(0, 2)" :key="r.id" :record="r" :deletable="false" />
      </div>
      <div v-else class="card">
        <p class="muted">還沒有摘要紀錄。發現異常時，從上方「我覺得怪怪的」開始描述，整理成就醫前摘要後就會自動存成一筆。</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home { gap: 16px; }
.home .card, .home .hero { border-radius: 24px; }

.hero {
  position: relative; overflow: hidden; border-radius: 28px; padding: 16px 18px 20px;
  background: linear-gradient(160deg, #fff 0%, var(--brand-100) 55%, var(--brand-200) 100%);
  box-shadow: var(--shadow);
}
.hero.has-bg { background-size: cover; background-position: center; background-repeat: no-repeat; }
.doodle { position: absolute; top: 10px; left: 50%; transform: translateX(-50%); width: 120px; height: 42px; color: var(--brand-300); opacity: .5; pointer-events: none; }

.badges-top { position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; }
.hbadge {
  display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-width: 34px; height: 34px;
  padding: 0 12px; border-radius: 999px; font-size: 14px; font-weight: 800;
  background: rgba(255, 255, 255, .92); color: var(--brand-600); box-shadow: var(--shadow-soft);
}
.hbadge .icon { color: var(--accent-yellow); }
.hbadge.warn { color: #fff; background: var(--action); }
.hbadge.warn .icon { color: #fff; }
.hbadge.ok { color: #fff; background: var(--primary); }
.hbadge.ok .icon { color: #fff; }

.mascot-area { position: relative; display: grid; place-items: center; height: 150px; }
.blob { position: absolute; width: 180px; height: 128px; border-radius: 50%; background: rgba(255,255,255,.5); filter: blur(3px); }
.mascot-btn { position: relative; z-index: 1; border: none; background: none; padding: 0; cursor: pointer; display: grid; place-items: center; }
.mascot { position: relative; color: var(--brand-600); line-height: 1; filter: drop-shadow(0 10px 14px rgba(46, 42, 38, .22)); animation: float 3.5s ease-in-out infinite; }
.add-photo { position: absolute; right: -6px; bottom: 2px; width: 28px; height: 28px; border-radius: 50%; background: var(--primary); color: #fff; display: grid; place-items: center; box-shadow: 0 0 0 3px var(--brand-100); }
.photo { width: 124px; height: 124px; border-radius: 50%; object-fit: cover; box-shadow: 0 8px 20px rgba(46, 42, 38, .25); animation: float 3.5s ease-in-out infinite; }
@keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }

.hero-foot { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; }
.pet-name { font-size: 24px; font-weight: 800; color: var(--neutral-900); display: inline-flex; align-items: center; gap: 6px; border: none; background: none; cursor: pointer; font-family: inherit; padding: 0; }
.pencil { opacity: .5; }
.desc { font-size: 13px; color: var(--neutral-700); margin: 0; }

.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip {
  display: inline-flex; align-items: center; gap: 5px;
  background: var(--neutral-0); border-radius: 999px; padding: 8px 13px;
  font-size: 13px; font-weight: 600; color: var(--neutral-700); box-shadow: var(--shadow-soft);
}
.chip .icon { color: var(--brand-600); }

.actions { display: grid; grid-template-columns: 1fr 1.3fr; gap: 10px; }
.actions .btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 15px; font-size: 16px; font-weight: 700; border-radius: var(--radius); }
.act-ghost { background: var(--primary-soft); color: var(--primary); }
.act-ghost:hover { background: #c8ddd8; }
.act-primary { background: var(--action); color: #fff; box-shadow: var(--shadow-soft); }
.act-primary:hover { background: var(--action-hover); }

ul { margin: 0 0 4px; padding-left: 20px; }
.row.between { display: flex; align-items: center; justify-content: space-between; }
.nomargin { margin: 0; }
.viewall { font-size: 13px; font-weight: 600; color: var(--primary); display: inline-flex; align-items: center; gap: 2px; border: none; background: none; cursor: pointer; font-family: inherit; padding: 0; }
.records-sec { display: flex; flex-direction: column; gap: 10px; }
.records-sec .head { padding: 0 2px; }
.rec-list { display: flex; flex-direction: column; gap: 10px; }
</style>

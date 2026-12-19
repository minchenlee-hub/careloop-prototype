<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useCare } from '../stores/care'
import { AI_MODE } from '../services/ai'
import { speciesLabel, type Species } from '../types'
import Icon from '../components/Icon.vue'

const care = useCare()
const router = useRouter()

// 物種頁籤：全部 ＋ 目前有毛孩的物種
const SPECIES_ORDER: Species[] = ['cat', 'dog', 'rabbit', 'rodent', 'bird', 'other']
const tab = ref<'all' | Species>('all')
const tabs = computed(() => [
  { key: 'all' as const, label: '全部', count: care.pets.length },
  ...SPECIES_ORDER.filter(sp => care.pets.some(p => p.species === sp)).map(sp => ({
    key: sp,
    label: speciesLabel[sp],
    count: care.pets.filter(p => p.species === sp).length,
  })),
])
const shownPets = computed(() => (tab.value === 'all' ? care.pets : care.pets.filter(p => p.species === tab.value)))

// 該毛孩是否有「待就醫」紀錄（卡片上顯示提醒徽章）
const pendingOf = (id: string) => care.records.some(r => r.petId === id && r.status === '待就醫')

function open(id: string) {
  care.selectPet(id)
  router.push('/')
}

function resetDemo() {
  care.reset()
  router.push('/login')
}
</script>

<template>
  <div class="stack">
    <div class="intro-card">
      <Icon name="info" :size="20" class="intro-ic" />
      <p>選擇要照護的毛孩，或新增一隻。一個帳號可以管理多隻毛孩。</p>
    </div>

    <div v-if="care.pets.length" class="list-area">
      <div class="cards">
        <button
          v-for="p in shownPets" :key="p.id"
          class="pcard" :class="`sp-${p.species}`" @click="open(p.id)"
        >
          <div class="pcard-top">
            <span class="pname">{{ p.name }}</span>
            <span class="pmeta">{{ p.ageYears }} 歲・{{ p.breed }}</span>
          </div>
          <div class="pcard-vis">
            <span class="blob" />
            <span class="avatar">
              <img v-if="p.photo" :src="p.photo" alt="毛孩照片" />
              <Icon v-else :name="p.avatar" :size="64" fill />
            </span>
            <span class="badges">
              <span v-if="pendingOf(p.id)" class="badge alert" title="有待就醫紀錄"><Icon name="priority_high" :size="15" /></span>
              <span class="badge kind">{{ p.species ? speciesLabel[p.species] : '未分類' }}</span>
            </span>
          </div>
          <span class="chev"><Icon name="chevron_right" :size="20" /></span>
        </button>

        <p v-if="!shownPets.length" class="muted empty">這個分類還沒有毛孩。</p>

        <button class="btn btn-soft add" @click="router.push('/new')">
          <Icon name="add" :size="20" /> 新增毛孩
        </button>
      </div>

      <div class="rail">
        <button
          v-for="t in tabs" :key="t.key"
          class="vtab" :class="{ on: tab === t.key }" @click="tab = t.key"
        >{{ t.label }}<span class="vcount">{{ t.count }}</span></button>
      </div>
    </div>

    <div v-else class="empty-state">
      <div class="empty-inner">
        <p class="muted">還沒有毛孩檔案<br>加入你的毛小孩吧！</p>
        <button class="btn btn-soft" @click="router.push('/new')">
          <Icon name="add" :size="20" /> 新增毛孩
        </button>
      </div>
    </div>

    <footer class="demo-bar">
      <span>{{ AI_MODE === 'mock' ? 'Demo 模式・AI 回應為模擬資料' : '連線 AI 模式' }}</span>
      <button class="link" @click="resetDemo">重設 Demo</button>
    </footer>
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

/* 清單＋右側垂直分類標籤 */
.list-area { display: flex; gap: 8px; align-items: stretch; }
.cards { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 14px; }

/* 大卡片：柔色塊 + 大頭像 + 名字年齡 + 狀態徽章 */
.pcard {
  position: relative; width: 100%; text-align: left; cursor: pointer; font: inherit;
  border: none; border-radius: var(--radius-lg); padding: 16px 16px 14px;
  background: var(--neutral-0); box-shadow: var(--shadow);
  display: flex; flex-direction: column; gap: 10px; overflow: hidden;
}
.pcard:hover { transform: translateY(-2px); transition: transform .14s ease; }
.pcard-top { display: flex; flex-direction: column; gap: 2px; position: relative; z-index: 2; padding-right: 26px; }
.pname { font-size: 19px; font-weight: 800; color: var(--neutral-900); }
.pmeta { font-size: 12.5px; color: var(--neutral-500); font-weight: 600; }
.chev { position: absolute; top: 16px; right: 14px; color: var(--neutral-300); z-index: 2; }

.pcard-vis { position: relative; height: 112px; display: flex; align-items: center; justify-content: center; }
.blob {
  position: absolute; width: 150px; height: 96px; border-radius: 50%;
  background: var(--brand-100); filter: blur(2px);
}
.sp-cat .blob { background: #f3e2cf; }
.sp-dog .blob { background: var(--brand-100); }
.sp-rodent .blob { background: #efe6d4; }
.avatar {
  position: relative; z-index: 1; width: 96px; height: 96px; border-radius: 50%;
  background: var(--brand-200); color: var(--brand-600);
  display: grid; place-items: center; overflow: hidden;
  box-shadow: 0 8px 18px rgba(46, 42, 38, .16);
}
.avatar img { width: 96px; height: 96px; object-fit: cover; }
.badges { position: absolute; right: 2px; bottom: 2px; z-index: 2; display: flex; align-items: center; gap: 6px; }
.badge {
  display: inline-flex; align-items: center; justify-content: center; gap: 3px;
  height: 28px; border-radius: 999px; font-size: 12px; font-weight: 700;
  background: var(--neutral-0); box-shadow: var(--shadow-soft);
}
.badge.kind { padding: 0 11px; color: var(--brand-600); }
.badge.alert { width: 28px; color: #fff; background: var(--action); }

/* 右側垂直分類標籤（仿參考圖側邊 tabs） */
.rail { display: flex; flex-direction: column; gap: 6px; flex-shrink: 0; padding-top: 4px; }
.vtab {
  writing-mode: vertical-rl; text-orientation: upright;
  border: none; cursor: pointer; font: inherit; font-size: 13px; font-weight: 700; letter-spacing: 2px;
  background: var(--neutral-100); color: var(--neutral-500);
  border-radius: 999px; padding: 12px 6px; display: inline-flex; align-items: center; gap: 6px;
}
.vtab.on { background: var(--action); color: #fff; }
.vcount { writing-mode: horizontal-tb; font-size: 11px; opacity: .9; }

.empty { text-align: center; padding: 16px 0; }
.empty-state {
  position: relative; width: 100%; min-height: 55vh; overflow: hidden;
  display: flex; align-items: center; justify-content: center;
  text-align: center; color: var(--neutral-700);
  padding: 24px 28px;
}
.empty-state::before {
  content: ''; position: absolute; inset: 0; z-index: 0;
  background: center top / cover no-repeat url('/empty-pets.png');
  opacity: .3;
}
.empty-inner { position: relative; z-index: 1; width: 100%; display: flex; flex-direction: column; align-items: center; gap: 16px; }
.empty-inner .muted { text-align: center; font-size: 17px; font-weight: 600; line-height: 1.6; color: var(--neutral-700); }
.empty-inner .btn-soft { width: auto; padding-left: 28px; padding-right: 28px; }

.btn-soft { background: var(--primary-soft); color: var(--primary); width: 100%; }
.btn-soft:hover { background: #c8ddd8; }
.add { margin-top: 2px; }
.demo-bar { display: flex; justify-content: space-between; align-items: center; margin-top: 4px; padding: 4px 4px; font-size: 12px; color: var(--neutral-500); }
.link { border: none; background: none; color: var(--neutral-500); text-decoration: underline; cursor: pointer; font: inherit; }
</style>

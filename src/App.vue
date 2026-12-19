<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCare } from './stores/care'
import Icon from './components/Icon.vue'
import BottomNav from './components/BottomNav.vue'
import EmptyPet from './components/EmptyPet.vue'

const route = useRoute()
const router = useRouter()
const care = useCare()

// 首頁往下捲動時收起「午安／日期」，只留固定的毛孩切換列
const scrolled = ref(false)
const onScroll = () => { scrolled.value = window.scrollY > 24 }
onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
onUnmounted(() => window.removeEventListener('scroll', onScroll))
const isVet = computed(() => route.meta.role === '獸醫')
const authFull = computed(() => route.meta.authFull === true)

// 毛孩相關頁面（非導引／非紀錄清單以外的功能頁都需要毛孩）
const ONBOARDING = ['login', 'signup', 'signup-email', 'pets', 'create', 'edit']
const petScoped = computed(() => !!route.name && !ONBOARDING.includes(route.name as string))
// 已登入但還沒有任何毛孩，且進入毛孩相關頁 → 顯示空狀態而非真正內容
const showEmpty = computed(() => !!care.user && !authFull.value && petScoped.value && !care.pets.length)
const isHome = computed(() => route.name === 'profile' && !showEmpty.value)
const showNav = computed(() => !!care.user && !authFull.value)
const canGoBack = computed(() => !isHome.value && route.name !== 'login')

// 飼主選單（帳號／登出）
const ownerMenu = computed(() => !!care.user && route.meta.role === '飼主')
const menuOpen = ref(false)
const menuWrap = ref<HTMLElement | null>(null)
function onDocClick(e: MouseEvent) {
  if (menuOpen.value && menuWrap.value && !menuWrap.value.contains(e.target as Node)) menuOpen.value = false
}
onMounted(() => document.addEventListener('click', onDocClick))
onUnmounted(() => document.removeEventListener('click', onDocClick))
function logout() {
  menuOpen.value = false
  care.logout()
  router.push('/login')
}

// 問候語與日期（參照附圖的首頁標題排版）
const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 11) return '早安'
  if (h < 18) return '午安'
  return '晚安'
})
const today = computed(() =>
  new Date().toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' }),
)

function goBack() {
  const n = route.name as string
  if (n === 'create') router.push('/pets')
  else if (n === 'edit') router.push('/')
  else if (n === 'pets') router.push('/')
  else if (n === 'record') router.push('/records')
  else if (n === 'records') router.push('/')
  else router.back()
}
</script>

<template>
  <div class="phone" :class="{ vet: isVet }">
    <header v-if="isHome" class="topbar greeting" :class="{ scrolled }">
      <div class="g-row">
        <button class="pet-switch" aria-label="切換毛孩" @click="router.push('/pets')">
          <span class="mini">
            <img v-if="care.pet.photo" :src="care.pet.photo" alt="" />
            <Icon v-else name="pets" :size="18" fill />
          </span>
          <span class="pname">{{ care.pet.name }}</span>
          <Icon name="unfold_more" :size="18" />
        </button>
        <span class="streak" title="連續照護天數"><Icon name="local_fire_department" :size="16" fill /> {{ care.logs.length }}</span>
      </div>
      <div class="greet">
        <span class="hello">{{ greeting }}</span>
        <span class="date">{{ today }}</span>
      </div>
    </header>
    <header v-else-if="!authFull" class="topbar">
      <button v-if="canGoBack" class="back" aria-label="上一步" @click="goBack"><Icon name="chevron_left" :size="24" /></button>
      <div class="titles">
        <span class="brand">CareLoop 毛孩照護圈</span>
        <h1>{{ route.meta.title }}</h1>
      </div>
      <div v-if="ownerMenu" ref="menuWrap" class="role-wrap">
        <button class="role role-btn" :class="{ on: menuOpen }" @click="menuOpen = !menuOpen">
          {{ route.meta.role }}<Icon name="arrow_drop_down" :size="18" />
        </button>
        <div v-if="menuOpen" class="menu">
          <span class="menu-email"><Icon name="account_circle" :size="18" /> {{ care.user?.email }}</span>
          <button class="menu-logout" @click="logout"><Icon name="logout" :size="18" /> 登出</button>
        </div>
      </div>
      <span v-else class="role" :class="{ vet: isVet }">{{ route.meta.role }}</span>
    </header>

    <main class="content" :class="{ bare: authFull }">
      <EmptyPet v-if="showEmpty" />
      <RouterView v-else />
    </main>

    <BottomNav v-if="showNav" />
  </div>
</template>

<style scoped>
.phone {
  width: 100%; max-width: 430px; min-height: 100vh;
  background: var(--neutral-50); display: flex; flex-direction: column;
  box-shadow: 0 0 40px rgba(46, 42, 38, .12);
}
.phone.vet { background: var(--neutral-50); }
.topbar {
  position: sticky; top: 0; z-index: 5;
  display: flex; align-items: center; gap: 10px;
  padding: 14px 16px;
  /* 淺淺的白色腳印 + 花磚青漸層底 */
  background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='170' height='72' viewBox='0 0 170 72'%3E%3Cg fill='%23ffffff'%3E%3Cg transform='translate(16,11) rotate(-14)' opacity='.30'%3E%3Cellipse cx='20' cy='26' rx='8' ry='6.4'/%3E%3Cellipse cx='9' cy='16' rx='2.9' ry='3.9'/%3E%3Cellipse cx='16' cy='11' rx='3.1' ry='4.3'/%3E%3Cellipse cx='24' cy='11' rx='3.1' ry='4.3'/%3E%3Cellipse cx='31' cy='16' rx='2.9' ry='3.9'/%3E%3C/g%3E%3Cg transform='translate(112,32) rotate(16) scale(.78)' opacity='.20'%3E%3Cellipse cx='20' cy='26' rx='8' ry='6.4'/%3E%3Cellipse cx='9' cy='16' rx='2.9' ry='3.9'/%3E%3Cellipse cx='16' cy='11' rx='3.1' ry='4.3'/%3E%3Cellipse cx='24' cy='11' rx='3.1' ry='4.3'/%3E%3Cellipse cx='31' cy='16' rx='2.9' ry='3.9'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E") right center / 170px 72px no-repeat,
    linear-gradient(135deg, var(--brand-200), var(--brand-300));
}
.topbar.greeting {
  position: sticky; top: 0; z-index: 5;
  /* 花磚青漸層底 + 淺淺的白色腳印（與子頁一致） */
  background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='90' viewBox='0 0 150 90'%3E%3Cg fill='%23ffffff'%3E%3Cg transform='translate(14,20) rotate(-14)' opacity='.30'%3E%3Cellipse cx='20' cy='26' rx='8' ry='6.4'/%3E%3Cellipse cx='9' cy='16' rx='2.9' ry='3.9'/%3E%3Cellipse cx='16' cy='11' rx='3.1' ry='4.3'/%3E%3Cellipse cx='24' cy='11' rx='3.1' ry='4.3'/%3E%3Cellipse cx='31' cy='16' rx='2.9' ry='3.9'/%3E%3C/g%3E%3Cg transform='translate(90,44) rotate(16) scale(.8)' opacity='.20'%3E%3Cellipse cx='20' cy='26' rx='8' ry='6.4'/%3E%3Cellipse cx='9' cy='16' rx='2.9' ry='3.9'/%3E%3Cellipse cx='16' cy='11' rx='3.1' ry='4.3'/%3E%3Cellipse cx='24' cy='11' rx='3.1' ry='4.3'/%3E%3Cellipse cx='31' cy='16' rx='2.9' ry='3.9'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E") right 8px center / 150px 90px no-repeat,
    linear-gradient(135deg, var(--brand-200), var(--brand-300));
  padding: 14px 18px 10px; flex-direction: column; align-items: stretch; gap: 0;
}
.g-row { display: flex; align-items: center; justify-content: space-between; }
.greet { margin-top: 10px; max-height: 64px; opacity: 1; overflow: hidden; transition: max-height .25s ease, opacity .2s ease, margin-top .25s ease; }
.greeting.scrolled { padding-bottom: 8px; }
.greeting.scrolled .greet { max-height: 0; opacity: 0; margin-top: 0; }
.pet-switch {
  display: inline-flex; align-items: center; gap: 8px;
  border: none; background: #fff; border-radius: 999px; padding: 5px 10px 5px 6px;
  cursor: pointer; font: inherit; font-weight: 700; color: var(--neutral-900);
  box-shadow: var(--shadow-soft);
}
.pet-switch .mini { width: 28px; height: 28px; border-radius: 50%; background: var(--brand-200); color: var(--brand-600); display: grid; place-items: center; overflow: hidden; }
.pet-switch .mini img { width: 28px; height: 28px; object-fit: cover; }
.pet-switch .pname { font-size: 15px; }
.pet-switch .icon:last-child { color: var(--neutral-500); }
.greet { display: flex; flex-direction: row; align-items: baseline; gap: 8px; }
.hello { font-size: 22px; font-weight: 800; color: var(--neutral-900); }
.date { font-size: 13px; color: var(--neutral-700); }
.streak {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 14px; font-weight: 700; color: var(--brand-600);
  background: #fff; padding: 6px 14px; border-radius: 999px; box-shadow: var(--shadow-soft);
}
.streak .icon { color: var(--accent-yellow); }
.vet .topbar { background: var(--neutral-100); }
.back { border: none; background: rgba(255,255,255,.6); width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; cursor: pointer; color: var(--neutral-900); }
.titles { flex: 1; display: flex; flex-direction: column; }
.brand { font-size: 12px; color: var(--brand-600); font-weight: 600; }
.vet .brand { color: var(--neutral-500); }
h1 { font-size: 19px; }
.role { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: #fff; color: var(--brand-600); }
.role.vet { background: var(--neutral-700); color: #fff; }
.role-wrap { position: relative; }
.role-btn {
  display: inline-flex; align-items: center; gap: 2px;
  border: none; cursor: pointer; font: inherit; font-size: 12px; font-weight: 700;
  padding: 4px 8px 4px 10px; box-shadow: var(--shadow-soft);
}
.role-btn .icon { color: var(--neutral-500); }
.role-btn.on { background: var(--brand-600); color: #fff; }
.role-btn.on .icon { color: #fff; }
.menu {
  position: absolute; top: calc(100% + 8px); right: 0; z-index: 20;
  min-width: 210px; display: flex; flex-direction: column;
  background: #fff; border-radius: 14px; padding: 6px; box-shadow: 0 10px 30px rgba(46, 42, 38, .22);
}
.menu-email {
  display: flex; align-items: center; gap: 8px; padding: 10px 12px;
  font-size: 13px; color: var(--neutral-700); border-bottom: 1px solid var(--neutral-100);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.menu-logout {
  display: flex; align-items: center; gap: 8px; padding: 11px 12px;
  border: none; background: none; cursor: pointer; font: inherit; font-size: 14px; font-weight: 700;
  color: var(--action); border-radius: 8px; text-align: left;
}
.menu-logout:hover { background: var(--neutral-50); }
.content { flex: 1; padding: 16px; }
.content.bare { padding: 0; }
</style>

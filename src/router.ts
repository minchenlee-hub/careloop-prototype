import { createRouter, createWebHashHistory } from 'vue-router'
import { useCare } from './stores/care'

/** 照護閉環的 8 個步驟（底部圓點導覽） */
export const steps = [
  { path: '/', name: 'profile', title: '毛孩檔案', role: '飼主', component: () => import('./views/PetProfile.vue') },
  { path: '/intake', name: 'intake', title: 'AI 問診', role: '飼主', component: () => import('./views/Intake.vue') },
  { path: '/triage', name: 'triage', title: '就醫建議', role: '飼主', component: () => import('./views/Triage.vue') },
  { path: '/summary', name: 'summary', title: '就醫前摘要', role: '飼主', component: () => import('./views/Summary.vue') },
  { path: '/vet', name: 'vet', title: '輸入醫囑', role: '飼主', component: () => import('./views/VetView.vue') },
  { path: '/order', name: 'order', title: '醫囑白話版', role: '飼主', component: () => import('./views/OrderPlain.vue') },
  { path: '/plan', name: 'plan', title: '照護計畫', role: '飼主', component: () => import('./views/CarePlan.vue') },
  { path: '/followup', name: 'followup', title: '每日紀錄', role: '飼主', component: () => import('./views/FollowUp.vue') },
] as const

/** 進入閉環前的導引畫面：登入帳號 → 毛孩清單 → 建立毛孩檔案 */
const onboarding = [
  { path: '/login', name: 'login', component: () => import('./views/Login.vue'), meta: { title: '登入', role: '飼主', onboarding: true, authFull: true } },
  { path: '/signup', name: 'signup', component: () => import('./views/SignUp.vue'), meta: { title: '建立帳號', role: '飼主', onboarding: true, authFull: true } },
  { path: '/signup/email', name: 'signup-email', component: () => import('./views/SignUpEmail.vue'), meta: { title: '以 Email 註冊', role: '飼主', onboarding: true, authFull: true } },
  { path: '/pets', name: 'pets', component: () => import('./views/PetList.vue'), meta: { title: '我的毛孩', role: '飼主', onboarding: true } },
  { path: '/new', name: 'create', component: () => import('./views/CreatePet.vue'), meta: { title: '建立毛孩檔案', role: '飼主', onboarding: true } },
  { path: '/pet/:id/edit', name: 'edit', component: () => import('./views/CreatePet.vue'), meta: { title: '編輯毛孩資料', role: '飼主', onboarding: true } },
]

/** 就醫紀錄：清單與明細（不屬於 8 步閉環，底部用導覽列切換） */
const records = [
  { path: '/records', name: 'records', component: () => import('./views/RecordsList.vue'), meta: { title: '摘要紀錄', role: '飼主', sub: true } },
  { path: '/records/:id', name: 'record', component: () => import('./views/RecordDetail.vue'), meta: { title: '紀錄明細', role: '飼主', sub: true } },
]

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    ...onboarding,
    ...records,
    ...steps.map((s, i) => ({ path: s.path, name: s.name, component: s.component, meta: { title: s.title, role: s.role, step: i + 1 } })),
  ],
  scrollBehavior: () => ({ top: 0 }),
})

// 導引守門：未登入 → 登入頁；已登入但未選毛孩 → 毛孩清單
router.beforeEach((to) => {
  const care = useCare()
  if (to.meta.authFull) return true
  if (!care.user) return { name: 'login' }
  // 清單、建檔、編輯頁在登入後一律可進入
  if (to.name === 'pets' || to.name === 'create' || to.name === 'edit') return true
  // 針對毛孩的頁面需要已選定一隻；若還沒選就自動選第一隻（可再用切換鈕更換）
  // 若帳號還沒有任何毛孩，仍允許進入，由畫面顯示「尚未新增毛孩」空狀態（避免看起來像壞掉）
  if (!care.hasActivePet && care.pets.length) care.selectPet(care.pets[0].id)
  return true
})

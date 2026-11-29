import { defineStore } from 'pinia'
import { ai } from '../services/ai'
import { runTriageRules, RED_ADVICE } from '../rules/triage'
import { dailyKcal, transitionSchedule } from '../rules/nutrition'
import { checkIntake } from '../rules/anomaly'
import { defaultVetOrder, seedLogs } from '../data/xiaoju'
import type { ChatMessage, DailyLog, PlainOrder, TriageResult, VetOrder, VisitSummary, Light, Pet, VisitRecord } from '../types'

const STORAGE_KEY = 'careloop-demo-v1'

const genId = () =>
  (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'pet-' + Date.now())

/** 深拷貝 store 內的響應式物件（structuredClone 無法複製 Vue reactive proxy） */
const snapshot = <T>(x: T): T => JSON.parse(JSON.stringify(x))

/** 一隻毛孩的照護流程狀態（問診對話、分流、摘要、醫囑、照護計畫…） */
interface Flow {
  chat: ChatMessage[]
  intakeDone: boolean
  triage: TriageResult | null
  summary: VisitSummary | null
  order: VetOrder
  plainOrder: PlainOrder | null
  logs: DailyLog[]
  recheck: VisitSummary | null
  /** 本次問診對應的就醫紀錄 id（每次新問診一筆） */
  currentVisitId: string | null
}

interface State {
  user: { email: string } | null
  pets: Pet[]
  activePetId: string | null
  records: VisitRecord[]
  /** 每隻毛孩各自的照護流程（以毛孩 id 為鍵），彼此獨立不互相覆蓋 */
  flows: Record<string, Flow>
  loading: string | null
}

/** 未有醫囑時的中性醫囑：數值安全（不致崩潰）、不帶任何特定病症內容 */
const neutralOrder = (): VetOrder => ({
  vetName: '',
  clinic: '',
  text: '',
  newFood: { name: '', kcalPerGram: 3.9 },
  energyFactor: 1.2,
  transitionDays: 7,
  fluidMl: 0,
  recheckInDays: 14,
})

/** 一隻毛孩的初始流程。示範主角小橘預載腎臟照護情境；其餘毛孩為乾淨的空流程。 */
const seedFlow = (petId: string): Flow =>
  petId === 'xiaoju'
    ? {
        chat: [],
        intakeDone: false,
        triage: null,
        summary: null,
        order: { ...structuredClone(defaultVetOrder), confirmedAt: '2026-11-24T02:00:00.000Z' },
        plainOrder: null,
        logs: structuredClone(seedLogs),
        recheck: null,
        currentVisitId: null,
      }
    : {
        chat: [],
        intakeDone: false,
        triage: null,
        summary: null,
        order: neutralOrder(),
        plainOrder: null,
        logs: [],
        recheck: null,
        currentVisitId: null,
      }

/** 開始新一輪問診時，只重置「問診對話」部分，保留已建立的照護計畫（醫囑、每日紀錄）。 */
const resetConsult = (f: Flow) => {
  f.chat = []
  f.intakeDone = false
  f.triage = null
  f.summary = null
  f.currentVisitId = null
}

/** 存取不到毛孩流程時的保底（避免讀取 undefined 崩潰），僅供邊界情況讀取用。 */
const FALLBACK_FLOW: Flow = seedFlow('')

const initial = (): State => ({
  user: null,
  pets: [],
  activePetId: null,
  records: [],
  flows: {},
  loading: null,
})

/** 取某隻毛孩最近一筆尚未結案（未「已完成」）的指定類型紀錄 */
const openOf = (records: VisitRecord[], petId: string | null, kind: '就醫' | '回診') =>
  [...records].reverse().find(r => r.petId === petId && r.kind === kind && r.status !== '已完成')

/** 從 state 取出目前選到的毛孩（未選時回退第一隻） */
const activePetOf = (s: State): Pet => s.pets.find(p => p.id === s.activePetId) ?? s.pets[0]

/** 從 state 取出目前毛孩的流程（缺則回退第一隻、再回退保底物件） */
const activeFlow = (s: State): Flow =>
  (s.activePetId && s.flows[s.activePetId]) || s.flows[s.pets[0]?.id] || FALLBACK_FLOW

function load(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const saved = JSON.parse(raw)
      // 相容舊版單一 pet 結構
      if (saved.pet && !saved.pets) {
        saved.pets = [{ id: 'legacy', ...saved.pet }]
        saved.activePetId = saved.activePetId ?? 'legacy'
      }
      delete saved.pet
      delete saved.onboarded
      // 相容舊版「單一全域流程」結構：把頂層流程欄位搬進目前毛孩的 flows
      if (!saved.flows) {
        const flowId = saved.activePetId ?? saved.pets?.[0]?.id ?? 'xiaoju'
        saved.flows = {
          [flowId]: {
            chat: saved.chat ?? [],
            intakeDone: saved.intakeDone ?? false,
            triage: saved.triage ?? null,
            summary: saved.summary ?? null,
            // 保留既有醫囑；若是未確認的種子醫囑，沿用該毛孩種子流程的確認時間（維持示範照護計畫）
            order: saved.order
              ? { ...saved.order, confirmedAt: saved.order.confirmedAt ?? seedFlow(flowId).order.confirmedAt }
              : seedFlow(flowId).order,
            plainOrder: saved.plainOrder ?? null,
            logs: saved.logs ?? [],
            recheck: saved.recheck ?? null,
            currentVisitId: saved.currentVisitId ?? null,
          },
        }
      }
      for (const k of ['chat', 'intakeDone', 'triage', 'summary', 'order', 'plainOrder', 'logs', 'recheck', 'currentVisitId'])
        delete saved[k]
      const state: State = { ...initial(), ...saved, loading: null }
      // 確保每隻毛孩都有流程
      for (const p of state.pets) if (!state.flows[p.id]) state.flows[p.id] = seedFlow(p.id)
      return state
    }
  } catch { /* 忽略毀損資料 */ }
  return initial()
}

export const useCare = defineStore('care', {
  state: load,
  getters: {
    /** 目前選到的毛孩；未選時回退第一隻避免讀取錯誤 */
    pet: (s): Pet => activePetOf(s),
    hasActivePet: s => !!s.pets.find(p => p.id === s.activePetId),
    /** 目前毛孩的照護流程 */
    flow: (s): Flow => activeFlow(s),
    // 以下為流程欄位的便捷讀取（供畫面使用；巢狀欄位可經 v-model 寫入）
    chat: (s): ChatMessage[] => activeFlow(s).chat,
    intakeDone: s => activeFlow(s).intakeDone,
    triage: (s): TriageResult | null => activeFlow(s).triage,
    summary: (s): VisitSummary | null => activeFlow(s).summary,
    order: (s): VetOrder => activeFlow(s).order,
    plainOrder: (s): PlainOrder | null => activeFlow(s).plainOrder,
    logs: (s): DailyLog[] => activeFlow(s).logs,
    recheck: (s): VisitSummary | null => activeFlow(s).recheck,
    currentVisitId: (s): string | null => activeFlow(s).currentVisitId,
    kcal: s => dailyKcal(activePetOf(s).weightKg, activeFlow(s).order.energyFactor),
    schedule: s =>
      transitionSchedule(
        dailyKcal(activePetOf(s).weightKg, activeFlow(s).order.energyFactor),
        activeFlow(s).order.transitionDays, activePetOf(s).currentFood.kcalPerGram, activeFlow(s).order.newFood.kcalPerGram,
      ),
    nextDay: s => (activeFlow(s).logs.at(-1)?.day ?? 0) + 1,
    intakeAlert: s => checkIntake(activeFlow(s).logs),
    /** 目前毛孩的就醫／回診紀錄，依日期由新到舊 */
    petRecords: s => s.records
      .filter(r => r.petId === s.activePetId)
      .slice()
      .sort((a, b) => (a.date.slice(0, 10) < b.date.slice(0, 10) ? 1 : a.date.slice(0, 10) > b.date.slice(0, 10) ? -1 : (a.date < b.date ? 1 : -1))),
    /** 目前就醫前摘要對應的那筆紀錄（含是否完成就醫的狀態） */
    activeVisit: s => {
      const f = activeFlow(s)
      if (!f.summary) return undefined
      if (f.currentVisitId) {
        const byId = s.records.find(r => r.id === f.currentVisitId)
        if (byId) return byId
      }
      return s.records.find(r => r.petId === s.activePetId && r.kind === '就醫' && r.summary.createdAt === f.summary!.createdAt)
    },
    /** 目前回診摘要對應的那筆紀錄 */
    activeRecheck: s => {
      const f = activeFlow(s)
      return f.recheck
        ? s.records.find(r => r.petId === s.activePetId && r.kind === '回診' && r.summary.createdAt === f.recheck!.createdAt)
        : undefined
    },
  },
  actions: {
    persist() {
      // 照片的暫存網址不跨重新整理，存檔時去掉
      const { loading, ...rest } = this.$state
      const flows = Object.fromEntries(
        Object.entries(rest.flows).map(([id, f]) => [
          id,
          { ...f, chat: f.chat.map(({ photoUrl, ...m }) => (photoUrl ? { ...m, photoUrl: 'saved' } : m)) },
        ]),
      )
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...rest, flows }))
      void loading
    },
    reset() {
      localStorage.removeItem(STORAGE_KEY)
      this.$patch(initial())
    },

    login(email: string) {
      this.user = { email }
      this.persist()
    },
    logout() {
      this.user = null
      this.activePetId = null
      this.persist()
    },
    /** 新增一隻毛孩，回傳新 id */
    addPet(pet: Omit<Pet, 'id'>): string {
      const id = genId()
      this.pets.push({ ...structuredClone(pet), id })
      this.flows[id] = seedFlow(id)
      this.persist()
      return id
    },
    /** 編輯既有毛孩資料（保留 id，不重置照護流程） */
    updatePet(id: string, data: Omit<Pet, 'id'>) {
      const i = this.pets.findIndex(p => p.id === id)
      if (i === -1) return
      this.pets[i] = { ...structuredClone(data), id }
      this.persist()
    },
    /** 選擇目前照護的毛孩（保留該毛孩自己的照護流程，不重置） */
    selectPet(id: string) {
      this.activePetId = id
      if (!this.flows[id]) this.flows[id] = seedFlow(id)
      this.persist()
    },
    /** 開始一次新的「怪怪的」問診：若上一輪已產生摘要，就重置成全新的一輪（保留照護計畫） */
    startConsult() {
      if (this.flow.summary) resetConsult(this.flow)
    },
    /** 刪除一隻毛孩（連同牠的摘要紀錄與照護流程）；若刪的是目前這隻就清空選取 */
    deletePet(id: string) {
      this.pets = this.pets.filter(p => p.id !== id)
      this.records = this.records.filter(r => r.petId !== id)
      delete this.flows[id]
      if (this.activePetId === id) this.activePetId = null
      this.persist()
    },

    /** 刪除單筆摘要紀錄 */
    deleteVisit(id: string) {
      this.records = this.records.filter(r => r.id !== id)
      for (const f of Object.values(this.flows)) if (f.currentVisitId === id) f.currentVisitId = null
      this.persist()
    },

    /** 整理成就醫前摘要時存成紀錄：同一次問診更新同一筆，新問診則新增一筆（待就醫） */
    saveVisitRecord() {
      const f = this.flow
      if (!f.summary || !this.activePetId) return
      const current = f.currentVisitId && this.records.find(r => r.id === f.currentVisitId)
      if (current) {
        current.summary = snapshot(f.summary)
        current.petSnapshot = snapshot(this.pet)
      } else {
        const id = genId()
        this.records.push({
          id,
          petId: this.activePetId,
          date: f.summary.createdAt,
          kind: '就醫',
          summary: snapshot(f.summary),
          petSnapshot: snapshot(this.pet),
          status: '待就醫',
        })
        f.currentVisitId = id
      }
    },
    /** 把多筆「待就醫」摘要紀錄合併成一筆（取代原本那幾筆） */
    mergeVisits(ids: string[]): string | undefined {
      const picked = this.records.filter(r => ids.includes(r.id) && r.kind === '就醫' && r.status === '待就醫')
      if (picked.length < 2) return
      const rank: Record<Light, number> = { red: 3, amber: 2, green: 1 }
      const light = picked.map(p => p.summary.triageLight).sort((a, b) => rank[b] - rank[a])[0]
      const timelineMap = new Map<string, string[]>()
      const timelineOrder: string[] = []
      for (const item of picked.flatMap(p => p.summary.timeline)) {
        if (!timelineMap.has(item.when)) {
          timelineMap.set(item.when, [])
          timelineOrder.push(item.when)
        }
        timelineMap.get(item.when)!.push(item.what)
      }
      const timeline = timelineOrder.map(when => ({
        when,
        what: [...new Set(timelineMap.get(when)!)].join('、'),
      }))
      const merged: VisitSummary = {
        createdAt: new Date().toISOString(),
        chiefComplaint: picked.map(p => p.summary.chiefComplaint).filter(Boolean).join('；'),
        timeline,
        dietAndMeds: [...new Set(picked.flatMap(p => p.summary.dietAndMeds))],
        photoNotes: picked.flatMap(p => p.summary.photoNotes),
        questionsForVet: [...new Set(picked.flatMap(p => p.summary.questionsForVet))],
        triageLight: light,
      }
      const id = genId()
      const petSnapshot = picked[0].petSnapshot
      this.records = this.records.filter(r => !ids.includes(r.id))
      this.records.push({ id, petId: picked[0].petId, date: merged.createdAt, kind: '就醫', summary: merged, petSnapshot, status: '待就醫' })
      // 若合併到的是目前問診那筆，讓目前摘要與紀錄維持對應
      const f = this.flows[picked[0].petId]
      if (f && f.currentVisitId && ids.includes(f.currentVisitId)) {
        f.currentVisitId = id
        f.summary = snapshot(merged)
      }
      this.persist()
      return id
    },
    /** 整理回診前摘要時自動存成一筆回診紀錄（待回診） */
    saveRecheckRecord() {
      const f = this.flow
      if (!f.recheck || !this.activePetId) return
      const open = openOf(this.records, this.activePetId, '回診')
      if (open) {
        open.summary = snapshot(f.recheck)
        open.petSnapshot = snapshot(this.pet)
      } else {
        this.records.push({
          id: genId(),
          petId: this.activePetId,
          date: f.recheck.createdAt,
          kind: '回診',
          summary: snapshot(f.recheck),
          petSnapshot: snapshot(this.pet),
          status: '待回診',
        })
      }
    },
    /** 標記就醫紀錄「是否完成就醫」：true→照護中（已就醫）、false→待就醫 */
    markVisited(id: string, visited: boolean, dateISO?: string) {
      const r = this.records.find(x => x.id === id)
      if (!r || r.kind !== '就醫' || r.status === '已完成') return
      r.status = visited ? '照護中' : '待就醫'
      if (visited && dateISO) r.date = dateISO
      this.persist()
    },
    /** 完成回診：回診紀錄結案，並把對應就醫紀錄標記為已完成 */
    completeRecheck(dateISO: string): string | null {
      const openR = openOf(this.records, this.activePetId, '回診')
      if (!openR) return null
      openR.status = '已完成'
      openR.date = dateISO
      const openV = openOf(this.records, this.activePetId, '就醫')
      if (openV) openV.status = '已完成'
      this.persist()
      return openR.id
    },

    startIntake() {
      const f = this.flow
      const opening = `嗨，我會幫你把${this.pet.name}的狀況整理成給獸醫看的摘要。請用你自己的話描述，最近哪裡怪怪的？`
      if (f.chat.length === 0) {
        f.chat.push({ role: 'ai', text: opening })
      } else if (f.chat.length === 1 && f.chat[0].role === 'ai') {
        // 對話尚未開始；若毛孩中途改名，更新開場白為最新名字
        f.chat[0].text = opening
      }
    },
    async sendOwnerMessage(text: string) {
      this.flow.chat.push({ role: 'owner', text })
      // 每次輸入都先跑紅燈規則：命中就直接停止問診
      const quick = runTriageRules(text)
      if (quick.light === 'red') {
        await this.finishIntake()
        return
      }
      this.loading = 'AI 正在整理追問…'
      const q = await ai.nextQuestion(this.pet, this.flow.chat)
      this.loading = null
      if (q) this.flow.chat.push({ role: 'ai', text: q })
      else {
        this.flow.chat.push({ role: 'ai', text: '謝謝，資訊差不多齊全了。按下方按鈕，我會先幫你看看要不要盡快就醫。' })
        this.flow.intakeDone = true
      }
      this.persist()
    },
    async sendPhoto(file: File) {
      const url = URL.createObjectURL(file)
      this.flow.chat.push({ role: 'owner', text: '（上傳照片）', photoUrl: url })
      this.loading = 'AI 正在描述照片…'
      const desc = await ai.describePhoto(this.pet, file.name)
      this.loading = null
      this.flow.chat.push({ role: 'ai', text: desc })
      this.persist()
    },
    async finishIntake() {
      const f = this.flow
      const all = f.chat.filter(m => m.role === 'owner').map(m => m.text).join('\n')
      const rule = runTriageRules(all)
      let advice = RED_ADVICE
      if (rule.light !== 'red') {
        this.loading = 'AI 正在說明分流結果…'
        advice = await ai.explainTriage(this.pet, rule.light, rule.matched)
        this.loading = null
      }
      f.triage = { ...rule, advice }
      f.intakeDone = true
      this.persist()
    },
    async makeSummary() {
      const f = this.flow
      if (!f.triage) await this.finishIntake()
      this.loading = 'AI 正在整理就醫前摘要…'
      f.summary = await ai.buildSummary(this.pet, f.chat, f.triage!)
      this.loading = null
      // 只要整理成就醫前摘要，就自動存成一筆紀錄
      this.saveVisitRecord()
      this.persist()
    },
    /** 捨棄本次整理的就醫前摘要：刪掉自動建立的紀錄、清除摘要與分流，但保留問診對話可回頭調整 */
    discardSummary() {
      const f = this.flow
      if (f.currentVisitId) this.records = this.records.filter(r => r.id !== f.currentVisitId)
      f.summary = null
      f.triage = null
      f.currentVisitId = null
      this.persist()
    },
    /** 更新目前就醫前摘要「想問醫師的問題」，並同步到已存的紀錄 */
    updateSummaryQuestions(questions: string[]) {
      const f = this.flow
      if (!f.summary) return
      f.summary.questionsForVet = [...questions]
      const rec = f.currentVisitId && this.records.find(r => r.id === f.currentVisitId)
      if (rec) rec.summary.questionsForVet = [...questions]
      this.persist()
    },
    async confirmOrder() {
      const f = this.flow
      // 正規化關鍵數值，避免空值／0 讓照護計畫計算出 NaN 或崩潰
      f.order.transitionDays = Math.max(1, Math.floor(Number(f.order.transitionDays) || 7))
      f.order.energyFactor = Number(f.order.energyFactor) || 1.2
      f.order.newFood.kcalPerGram = Number(f.order.newFood.kcalPerGram) || 3.9
      f.order.fluidMl = Number(f.order.fluidMl) || 0
      f.order.recheckInDays = Math.max(0, Math.floor(Number(f.order.recheckInDays) || 0))
      f.order.confirmedAt = new Date().toISOString()
      this.loading = 'AI 正在把醫囑改寫成白話版…'
      f.plainOrder = await ai.rewriteOrder(this.pet, f.order)
      this.loading = null
      // 把醫囑掛到本次問診的就醫紀錄
      const current = f.currentVisitId && this.records.find(r => r.id === f.currentVisitId)
      if (current) current.order = snapshot(f.order)
      this.persist()
    },
    addLog(intakePercent: number, fluidDone: boolean, note?: string) {
      this.flow.logs.push({ day: this.nextDay, intakePercent, fluidDone, note })
      this.persist()
    },
    async makeRecheck() {
      const f = this.flow
      this.loading = 'AI 正在整理回診摘要…'
      f.recheck = await ai.buildRecheckSummary(this.pet, f.order, f.logs)
      this.loading = null
      // 整理回診摘要即自動存成一筆回診紀錄
      this.saveRecheckRecord()
      this.persist()
    },
  },
})

export const lightMeta: Record<Light, { label: string; icon: string; cls: string }> = {
  red: { label: '紅燈・請立即就醫', icon: 'warning', cls: 'light-red' },
  amber: { label: '黃燈・建議盡快預約門診', icon: 'priority_high', cls: 'light-amber' },
  green: { label: '綠燈・持續觀察記錄', icon: 'check', cls: 'light-green' },
}

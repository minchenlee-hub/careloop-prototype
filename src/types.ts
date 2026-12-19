export type Light = 'red' | 'amber' | 'green'

export type Species = 'cat' | 'dog' | 'rabbit' | 'rodent' | 'bird' | 'other'

/** 物種分類的顯示名稱 */
export const speciesLabel: Record<Species, string> = {
  cat: '貓',
  dog: '犬',
  rabbit: '兔',
  rodent: '鼠',
  bird: '鳥',
  other: '其他',
}

export interface Pet {
  id: string
  name: string
  /** 物種分類；無品種也無照片可判時為 null（未分類） */
  species: Species | null
  breed: string
  ageYears: number
  sex: string
  weightKg: number
  history: string[]
  currentFood: { name: string; kcalPerGram: number }
  /** Material Symbols 圖示名稱（例如 'pets'），未上傳照片時使用 */
  avatar: string
  /** 飼主上傳的照片（已縮圖的 data URL），有照片時優先顯示 */
  photo?: string
}

/** AI 依毛孩基本資料推估的飲食建議（僅供參考，非處方） */
export interface DietSuggestion {
  name: string
  kcalPerGram: number
  rationale: string
}

export interface ChatMessage {
  role: 'owner' | 'ai'
  text: string
  photoUrl?: string
}

export interface TriageResult {
  light: Light
  /** 命中的規則（由規則引擎產生，不經 AI） */
  matched: string[]
  /** 給飼主看的白話說明 */
  advice: string
}

export interface VisitSummary {
  createdAt: string
  chiefComplaint: string
  timeline: { when: string; what: string }[]
  dietAndMeds: string[]
  photoNotes: string[]
  questionsForVet: string[]
  triageLight: Light
}

/** 獸醫填寫的醫囑：自由文字 + 結構化欄位（數字一律由獸醫提供） */
export interface VetOrder {
  vetName: string
  clinic: string
  confirmedAt?: string
  text: string
  newFood: { name: string; kcalPerGram: number }
  energyFactor: number
  transitionDays: number
  fluidMl: number
  recheckInDays: number
}

export interface PlainOrder {
  explanation: string[]
  todos: { id: string; text: string; when: string }[]
}

export interface DailyLog {
  day: number
  intakePercent: number
  fluidDone: boolean
  note?: string
}

/** 一筆就醫／回診紀錄：封存當下的摘要，之後可掛上醫囑，形成時間軸 */
export interface VisitRecord {
  id: string
  petId: string
  /** 就醫／回診日期（ISO） */
  date: string
  kind: '就醫' | '回診'
  summary: VisitSummary
  /** 建立當下的毛孩資料快照，供封存紀錄顯示（避免顯示毛孩「現在」的體重／年齡） */
  petSnapshot?: Pet
  order?: VetOrder
  /** 待就醫／待回診＝摘要已整理尚未前往；照護中＝已完成就醫；已完成＝已回診結案 */
  status: '待就醫' | '待回診' | '照護中' | '已完成'
}

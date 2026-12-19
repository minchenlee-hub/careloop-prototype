import type { ChatMessage, Pet, PlainOrder, TriageResult, VetOrder, VisitSummary, DailyLog, Species } from '../../types'

/** 依照片辨識出的毛孩身分：品種名（例如「虎斑貓」）與所屬物種 */
export interface PhotoIdentity {
  breed: string
  species: Species
}

/**
 * CareLoop 的所有 AI 能力都經過這個介面。
 * mockAi（模擬）與 liveAi（真實 API）實作同一組函式，
 * 用 VITE_AI_MODE=mock|live 切換，畫面程式不需修改。
 *
 * 安全邊界（真實版提示詞也必須遵守）：
 * - 不輸出疾病名稱判斷、藥物或劑量
 * - 醫囑改寫只能重述獸醫寫的內容
 * - 紅燈由規則引擎決定，AI 只補充黃／綠燈的白話說明
 */
export interface AiService {
  /** 依飼主輸入的文字判斷物種分類（貓／犬／兔／鼠／鳥／其他） */
  classifySpecies(text: string): Promise<Species>
  /** 依飼主上傳的照片辨識品種與物種（例如「虎斑貓」＋貓）；無法辨識時回傳 null（未分類） */
  identifyFromPhoto(photoDataUrl: string): Promise<PhotoIdentity | null>
  /** 依問診範本產生下一個追問；回傳 null 代表資訊已足夠 */
  nextQuestion(pet: Pet, chat: ChatMessage[]): Promise<string | null>
  /** 用中性語句描述飼主上傳的照片 */
  describePhoto(pet: Pet, photoName: string): Promise<string>
  /** 把對話整理成就醫前摘要 */
  buildSummary(pet: Pet, chat: ChatMessage[], triage: TriageResult): Promise<VisitSummary>
  /** 把獸醫醫囑改寫成飼主看得懂的說明與待辦 */
  rewriteOrder(pet: Pet, order: VetOrder): Promise<PlainOrder>
  /** 每日照護小提醒；帶入每日紀錄 logs，供日後依實際食量／輸液狀況個人化 */
  careTip(pet: Pet, day: number, order: VetOrder, logs: DailyLog[]): Promise<string>
  /** 把診後紀錄整理成下次回診的摘要 */
  buildRecheckSummary(pet: Pet, order: VetOrder, logs: DailyLog[]): Promise<VisitSummary>
}

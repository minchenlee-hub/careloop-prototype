import type { Light } from '../types'

/**
 * 分流規則引擎（不經 AI）。
 * 紅燈清單需經獸醫顧問校正後再定稿。
 */
const RED_FLAGS: { label: string; keywords: string[] }[] = [
  { label: '呼吸困難或張口呼吸', keywords: ['呼吸困難', '張口呼吸', '喘不過氣', '呼吸很喘'] },
  { label: '無法排尿', keywords: ['尿不出', '無法排尿', '沒有尿', '一直蹲貓砂'] },
  { label: '抽搐或失去意識', keywords: ['抽搐', '痙攣', '昏迷', '叫不醒', '失去意識'] },
  { label: '疑似誤食有毒物質', keywords: ['誤食', '吃到百合', '吃到藥', '巧克力'] },
  { label: '大量出血或嚴重外傷', keywords: ['大量出血', '血流不止', '車禍', '摔落'] },
  { label: '後腳突然無力或癱瘓', keywords: ['後腳癱', '後腳無力', '拖著腳', '不能走'] },
]

const AMBER_SIGNS: { label: string; keywords: string[] }[] = [
  { label: '喝水量增加', keywords: ['喝水', '水碗', '多喝'] },
  { label: '食慾下降', keywords: ['吃得少', '吃比較少', '吃得比較少', '不吃', '食慾'] },
  { label: '嘔吐', keywords: ['吐'] },
  { label: '尿量或尿塊變化', keywords: ['尿塊', '尿很多', '尿量'] },
  { label: '體重下降', keywords: ['變瘦', '體重下降', '瘦了'] },
  { label: '精神變差', keywords: ['沒精神', '精神差', '一直睡', '躲起來'] },
]

export interface TriageRuleResult {
  light: Light
  matched: string[]
}

export function runTriageRules(allOwnerText: string): TriageRuleResult {
  const red = RED_FLAGS.filter(r => r.keywords.some(k => allOwnerText.includes(k))).map(r => r.label)
  if (red.length) return { light: 'red', matched: red }
  const amber = AMBER_SIGNS.filter(r => r.keywords.some(k => allOwnerText.includes(k))).map(r => r.label)
  // 高齡（10 歲以上）且有 2 項以上變化 → 黃燈；只有 1 項也給黃燈提醒觀察
  if (amber.length) return { light: 'amber', matched: amber }
  return { light: 'green', matched: [] }
}

export const RED_ADVICE =
  '這些狀況可能很緊急。請立即聯繫動物醫院或前往急診，不要等待線上整理完成。'

import type { AiService } from './types'

/**
 * 真實 AI 版本（尚未啟用）。
 * 前端只呼叫自己的後端函式 /api/ai，API 金鑰放在伺服器端，不放進前端。
 * 每個 task 對應 AiService 的一個函式，後端負責組提示詞並以固定 JSON 格式回傳。
 */
const ENDPOINT = import.meta.env.VITE_AI_ENDPOINT ?? '/api/ai'

async function call<T>(task: keyof AiService, payload: unknown): Promise<T> {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task, payload }),
  })
  if (!res.ok) throw new Error(`AI 服務錯誤：${res.status}`)
  return (await res.json()) as T
}

export const liveAi: AiService = {
  classifySpecies: (text) => call('classifySpecies', { text }),
  identifyFromPhoto: (photoDataUrl) => call('identifyFromPhoto', { photoDataUrl }),
  nextQuestion: (pet, chat) => call('nextQuestion', { pet, chat }),
  describePhoto: (pet, photoName) => call('describePhoto', { pet, photoName }),
  buildSummary: (pet, chat, triage) => call('buildSummary', { pet, chat, triage }),
  rewriteOrder: (pet, order) => call('rewriteOrder', { pet, order }),
  careTip: (pet, day, order, logs) => call('careTip', { pet, day, order, logs }),
  buildRecheckSummary: (pet, order, logs) => call('buildRecheckSummary', { pet, order, logs }),
}

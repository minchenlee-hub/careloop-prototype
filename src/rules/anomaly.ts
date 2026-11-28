import type { DailyLog, Light } from '../types'

/** 診後異常偵測（不經 AI）：單日食量低於 60%，或連續 2 天低於 75% → 黃燈 */
export function checkIntake(logs: DailyLog[]): { light: Light; reason?: string } {
  const last = logs[logs.length - 1]
  if (!last) return { light: 'green' }
  if (last.intakePercent < 60) {
    return { light: 'amber', reason: `第 ${last.day} 天食量只有平常的 ${last.intakePercent}%` }
  }
  const prev = logs[logs.length - 2]
  if (prev && prev.intakePercent < 75 && last.intakePercent < 75) {
    return { light: 'amber', reason: `連續兩天食量低於 75%` }
  }
  return { light: 'green' }
}

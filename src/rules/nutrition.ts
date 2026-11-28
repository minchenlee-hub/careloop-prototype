/**
 * 營養計算（不經 AI）。
 * 係數與飼料熱量一律來自獸醫醫囑，系統不自行推薦飼料。
 */
export function restingEnergy(weightKg: number): number {
  // RER = 70 × 體重(kg)^0.75
  return 70 * Math.pow(weightKg, 0.75)
}

export function dailyKcal(weightKg: number, factor: number): number {
  return Math.round(restingEnergy(weightKg) * factor)
}

export interface TransitionDay {
  day: number
  newRatio: number
  newGrams: number
  oldGrams: number
}

/** 漸進換食：依天數平均分成 4 段（25% → 50% → 75% → 100%），最後一天必為 100%。
 * days 會被正規化為 ≥1 的整數，避免空輸入／0 造成空排程而讓畫面崩潰。 */
export function transitionSchedule(
  kcal: number,
  days: number,
  oldKcalPerG: number,
  newKcalPerG: number,
): TransitionDay[] {
  const steps = [0.25, 0.5, 0.75, 1]
  const n = Math.max(1, Math.floor(Number(days) || 1))
  const oldK = Number(oldKcalPerG) || 1
  const newK = Number(newKcalPerG) || 1
  const k = Number(kcal) || 0
  return Array.from({ length: n }, (_, i) => {
    const ratio = n <= 1 ? 1 : steps[Math.min(steps.length - 1, Math.round((i / (n - 1)) * (steps.length - 1)))]
    return {
      day: i + 1,
      newRatio: ratio,
      newGrams: Math.round((k * ratio) / newK),
      oldGrams: Math.round((k * (1 - ratio)) / oldK),
    }
  })
}

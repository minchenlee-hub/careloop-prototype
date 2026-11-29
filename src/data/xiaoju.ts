import type { Pet, VetOrder, DailyLog } from '../types'

/** 虛構示範角色：小橘。病史與數值皆為自編，非真實病例。完整照護 Demo 以小橘為主角。 */
export const xiaoju: Pet = {
  id: 'xiaoju',
  name: '小橘',
  species: 'cat',
  breed: '米克斯（橘貓）',
  ageYears: 13,
  sex: '公・已結紮',
  weightKg: 4.2,
  history: ['2025/10 健檢：腎指數偏高，醫師建議追蹤', '每年施打疫苗'],
  currentFood: { name: '一般成貓乾糧', kcalPerGram: 3.7 },
  avatar: 'pets', // Material Symbols 圖示名稱
}

/** 第二隻示範毛孩，用來示範「一位飼主、多隻毛孩」的清單。 */
export const duoduo: Pet = {
  id: 'duoduo',
  name: '多多',
  species: 'dog',
  breed: '米克斯犬',
  ageYears: 3,
  sex: '母・已結紮',
  weightKg: 8.5,
  history: ['每年施打疫苗', '體態標準，活動力佳'],
  currentFood: { name: '一般成犬乾糧', kcalPerGram: 3.8 },
  avatar: 'pets',
}

/** 登入後預設帶入的毛孩清單（示範資料） */
export const seedPets: Pet[] = [xiaoju, duoduo]

/** 問診示範描述：依目前毛孩名字帶入 */
export const sampleOpening = (name: string) =>
  `${name}這一週好像一直喝水，水碗很快就空了，飯也吃得比較少，昨天吐了一次。`

export const defaultVetOrder: VetOrder = {
  vetName: '王醫師（示範）',
  clinic: '示範動物醫院',
  text:
    '血檢顯示腎指數上升，與去年相比持續變化。\n' +
    '1. 改為腎臟處方飼料，7 天漸進換食。\n' +
    '2. 每日皮下輸液 100 ml。\n' +
    '3. 每日記錄食量與精神，食量明顯下降請回報。\n' +
    '4. 30 天後回診複檢血液。',
  newFood: { name: '獸醫指定腎臟處方乾糧', kcalPerGram: 3.9 },
  energyFactor: 1.2,
  transitionDays: 7,
  fluidMl: 100,
  recheckInDays: 30,
}

/** 診後前 3 天的預載紀錄，Demo 從第 4 天開始操作 */
export const seedLogs: DailyLog[] = [
  { day: 1, intakePercent: 100, fluidDone: true },
  { day: 2, intakePercent: 90, fluidDone: true },
  { day: 3, intakePercent: 85, fluidDone: true },
]

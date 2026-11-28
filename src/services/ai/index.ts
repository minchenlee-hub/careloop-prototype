import type { AiService } from './types'
import { mockAi } from './mockAi'
import { liveAi } from './liveAi'

export const AI_MODE: 'mock' | 'live' = import.meta.env.VITE_AI_MODE === 'live' ? 'live' : 'mock'

export const ai: AiService = AI_MODE === 'live' ? liveAi : mockAi
export type { AiService }

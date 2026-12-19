import type { AiService } from './types'
import type { VisitSummary } from '../../types'

/** 模擬 AI 回應延遲，讓 Demo 看起來像真實呼叫 */
const think = (ms = 900) => new Promise(r => setTimeout(r, ms))

/** 依「飼主提到的症狀」挑選相關追問（非固定順序，命中才問；一次只問一題） */
const SYMPTOM_QS: { test: RegExp; ask: (name: string) => string }[] = [
  { test: /喝水|飲水|口渴|水碗/, ask: n => `${n}的喝水量大概增加多少？` },
  { test: /食慾|食量|沒胃口|厭食|不吃|吃.{0,4}少|飯.{0,3}少/, ask: n => `${n}現在大概吃平常的幾成？` },
  { test: /嘔吐|吐了|吐出|想吐|反胃/, ask: () => '吐出來的是食物、毛球，還是液體？' },
  { test: /拉肚子|腹瀉|軟便|稀便|水便/, ask: n => `${n}的便便是軟便、水便，還是帶黏液或血絲？` },
  { test: /血尿|尿不出|頻尿|排尿|亂尿|尿量/, ask: n => `${n}上廁所會不會用力，或一直進出貓砂盆／尿盆？` },
  { test: /精神|沒精神|趴|懶|虛弱|嗜睡|躲/, ask: n => `${n}的精神和活動力跟平常比怎麼樣？` },
  { test: /咳嗽|咳/, ask: n => `${n}的咳嗽像乾咳還是有痰？` },
  { test: /呼吸|喘/, ask: n => `${n}安靜休息時呼吸會不會很用力或張嘴喘？` },
  { test: /跛|瘸|走路|後腳|前腳|關節|一拐/, ask: n => `${n}是哪一隻腳不舒服，什麼時候開始的？` },
  { test: /抓癢|皮膚|掉毛|脫毛|紅疹|搔|抓到/, ask: n => `${n}主要抓哪些部位？` },
  { test: /發燒|體溫|燙|發熱/, ask: n => `有量到${n}的體溫嗎？大概幾度？` },
  { test: /腫|硬塊|腫塊|長包/, ask: () => `腫塊在哪個部位、大概多大？` },
  { test: /流鼻水|鼻涕|打噴嚏/, ask: n => `${n}的鼻水是透明還是黃綠色？` },
  { test: /眼睛|眼屎|流淚|結膜|瞇眼/, ask: n => `${n}的眼睛分泌物是透明、黃綠色還是帶血？` },
  { test: /抽搐|癲癇|發抖|顫抖|痙攣/, ask: n => `發作時${n}意識清楚嗎？` },
  { test: /變瘦|消瘦|瘦了/, ask: n => `${n}體重下降大概多久了？` },
]

export const mockAi: AiService = {
  async classifySpecies(text) {
    await think(600)
    const s = text.trim().toLowerCase()
    // 依序比對；龍貓含「貓」但屬鼠科，故鼠類先於貓類
    if (/犬|狗|汪|柴|柯基|貴賓|黃金|拉布拉多|博美|吉娃娃|雪納瑞|鬥牛|臘腸|哈士奇|狼犬|米格魯|瑪爾濟斯|比熊|dog|puppy|doggo|woof/.test(s)) return 'dog'
    if (/鼠|倉鼠|天竺鼠|黃金鼠|老鼠|龍貓|鼠科|hamster|mouse|rat|chinchilla|gerbil/.test(s)) return 'rodent'
    if (/兔|rabbit|bunny/.test(s)) return 'rabbit'
    if (/鳥|鸚鵡|文鳥|鴨|鵝|雞|parrot|bird/.test(s)) return 'bird'
    if (/貓|喵|咪|橘貓|布偶|美短|英短|波斯|緬因|折耳|暹羅|虎斑|三花|賓士貓|cat|kitty|kitten|meow/.test(s)) return 'cat'
    return 'other'
  },

  // mock 模式沒有視覺模型，看不到照片內容。
  // 為了 demo，有上傳照片時固定回傳「虎斑貓／貓」示範辨識結果；
  // 真實版（liveAi）才會把照片送後端視覺模型，依實際照片辨識品種與物種。
  async identifyFromPhoto(photoDataUrl) {
    await think(600)
    if (!photoDataUrl) return null
    return { breed: '虎斑貓', species: 'cat' }
  },

  async nextQuestion(pet, chat) {
    await think(700)
    // 蒐集飼主目前為止說過的話，依偵測到的症狀動態挑追問（非固定順序）
    const ownerText = chat.filter(m => m.role === 'owner').map(m => m.text).join('\n')
    const asked = new Set(chat.filter(m => m.role === 'ai').map(m => m.text))
    const askedCount = chat.filter(m => m.role === 'ai').length - 1 // 扣掉開場白

    // 1) 針對提到的症狀的相關追問
    const symptomQs = SYMPTOM_QS.filter(s => s.test.test(ownerText)).map(s => s.ask(pet.name))
    // 2) 通用補充：沒提到時間就問持續時間；最後問整體狀況收尾
    const generalQs: string[] = []
    if (!/天|週|禮拜|星期|多久|突然|開始|昨|今|前天|一陣子/.test(ownerText))
      generalQs.push(`這些狀況大概持續多久了？`)
    generalQs.push(`除了上面提到的，${pet.name}整體精神和食慾還正常嗎？`)

    // 挑第一個「還沒問過」的題目；問滿 4 題追問就收尾
    const next = [...symptomQs, ...generalQs].find(q => !asked.has(q))
    if (!next || askedCount >= 4) return null
    return next
  },

  async describePhoto(pet, photoName) {
    await think(1200)
    return `照片（${photoName}）中可見一灘以液體為主的嘔吐物，含少量未消化乾糧顆粒，未見明顯血色。以上為影像外觀描述，供${pet.name}的獸醫參考。`
  },


  async buildSummary(pet, chat, triage) {
    await think(1500)
    // 依「飼主在問診中實際說的話」整理，而非固定腳本
    const ownerMsgs = chat
      .filter(m => m.role === 'owner' && m.text && !m.photoUrl)
      .map(m => m.text.trim())
      .filter(Boolean)
    const allText = ownerMsgs.join('\n')
    const clip = (t: string, n = 48) => (t.length > n ? t.slice(0, n) + '…' : t)

    // 症狀關鍵詞 → 標準化描述
    const SYMPTOMS: [RegExp, string][] = [
      [/喝水|飲水|口渴|水碗|喝的/, '飲水量增加'],
      [/食慾|食量|沒胃口|厭食|不吃|吃.{0,4}少|吃得下|飯.{0,3}少/, '食慾下降'],
      [/嘔吐|吐了|吐出|想吐|反胃/, '嘔吐'],
      [/拉肚子|腹瀉|軟便|稀便|水便/, '腹瀉'],
      [/便祕|便秘|大不出|排便困難/, '排便困難'],
      [/血尿|尿不出|頻尿|排尿|亂尿|尿量/, '排尿異常'],
      [/精神|沒精神|趴|懶|虛弱|嗜睡|躲/, '精神變差'],
      [/咳嗽|咳/, '咳嗽'],
      [/呼吸|喘|呼吸急/, '呼吸異常'],
      [/跛|瘸|走路|後腳|前腳|關節|一拐/, '行動異常'],
      [/抓癢|皮膚|掉毛|脫毛|紅疹|搔|抓到/, '皮膚或毛髮異常'],
      [/發燒|體溫|燙|發熱/, '體溫異常'],
      [/腫|硬塊|腫塊|長包/, '出現腫塊'],
      [/流鼻水|鼻涕|打噴嚏/, '鼻部症狀'],
      [/眼睛|眼屎|流淚|結膜|瞇眼/, '眼部症狀'],
      [/抽搐|癲癇|發抖|顫抖|痙攣/, '神經症狀'],
      [/變瘦|消瘦|體重.{0,3}輕|瘦了/, '體重下降'],
    ]
    const detected = SYMPTOMS.filter(([re]) => re.test(allText)).map(([, label]) => label)

    // 從一段描述推測發生時間
    const timeOf = (t: string): string => {
      if (/昨晚|昨天/.test(t)) return '昨天'
      if (/前天/.test(t)) return '前天'
      if (/今天|今早|剛剛|現在|今晚/.test(t)) return '今天'
      if (/一週|一星期|一禮拜|七天|這週|本週/.test(t)) return '約一週內'
      if (/兩三天|三天|四天|五天|這幾天|近幾天|幾天/.test(t)) return '近幾天'
      if (/一直|持續|好幾天|很久|最近|一陣子/.test(t)) return '持續一段時間'
      return '問診時提到'
    }

    const chiefComplaint = detected.length
      ? `依飼主問診描述，${pet.name}出現${detected.join('、')}等狀況。`
      : ownerMsgs.length
        ? `飼主主述：${clip(ownerMsgs.join('；'), 120)}`
        : `飼主描述${pet.name}近期出現異常狀況。`

    // 把每則飼主回覆對應到前一則 AI 的提問，摘要才看得出在回答什麼
    const ownerTurns: { question: string; answer: string }[] = []
    for (let i = 0; i < chat.length; i++) {
      const m = chat[i]
      if (m.role !== 'owner' || !m.text?.trim() || m.photoUrl) continue
      let question = ''
      for (let j = i - 1; j >= 0; j--) {
        if (chat[j].role === 'ai' && chat[j].text?.trim()) { question = chat[j].text.trim(); break }
      }
      ownerTurns.push({ question, answer: m.text.trim() })
    }

    // 把「提問＋回覆」依追問主題整理成乾淨短句，例如「目前喝水量：50cc」
    // 去掉答案開頭的概數／增減詞，讓數值與描述乾淨呈現
    const strip = (s: string) => s.trim().replace(/^(大約|大概|約|差不多|增加了?|減少了?|多了|少了|變成|是)/, '').trim()
    const digest = (q: string, a: string): string => {
      const answer = strip(a)
      if (/喝水量|飲水量|喝水.*多少|水.*(喝|喝了|增加).*多少/.test(q)) return `目前喝水量：${answer}`
      if (/吃.*平常|食量.*幾成|吃.*幾成/.test(q)) return `現在飲食約平常的${answer.replace(/^吃/, '')}`
      if (/吐出來的是|嘔吐物|吐.*(食物|毛球|液體)/.test(q)) return `吐出${answer}的現象`
      if (/便便|糞便|大便|軟便|水便/.test(q)) return `排便狀況：${answer}`
      if (/上廁所|排尿|貓砂盆|尿盆/.test(q)) return `排尿狀況：${answer}`
      if (/精神.*(活動力|平常)/.test(q)) return `目前精神：${answer}`
      if (/整體.*(精神|食慾|還正常)/.test(q))
        return /^(精神|食慾|活力|活動力|都|全部|整體)/.test(answer) ? `目前${answer}` : `整體狀況：${answer}`
      if (/咳嗽/.test(q)) return `咳嗽狀況：${answer}`
      if (/呼吸|喘/.test(q)) return `呼吸狀況：${answer}`
      if (/體溫|幾度/.test(q)) return `目前體溫：${answer}`
      if (/哪.*腳|哪一?隻腳/.test(q)) return `不適部位：${answer}`
      if (/抓.*部位|哪些部位|部位/.test(q)) return `患部：${answer}`
      if (/鼻水|鼻涕/.test(q)) return `鼻部分泌物：${answer}`
      if (/眼睛|分泌物/.test(q)) return `眼部分泌物：${answer}`
      if (/多久/.test(q)) return `已持續：${answer}`
      return clip(answer)
    }

    // 第一句（主述）不寫提問，後續回覆整理成 AI 彙整後的內容
    const rawTimeline = ownerTurns.length
      ? ownerTurns.map(({ question, answer }, idx) => ({
          when: timeOf(answer),
          what: idx === 0 || !question ? clip(answer) : digest(question, answer),
        }))
      : [{ when: '問診時提到', what: `飼主描述${pet.name}近期狀況` }]

    const timelineMap = new Map<string, string[]>()
    const timelineOrder: string[] = []
    for (const item of rawTimeline) {
      if (!timelineMap.has(item.when)) {
        timelineMap.set(item.when, [])
        timelineOrder.push(item.when)
      }
      timelineMap.get(item.when)!.push(item.what)
    }
    // 每個回答內容以句點結束
    const endPeriod = (s: string) => (/[。．.！!？?…；;]$/.test(s.trim()) ? s.trim() : s.trim() + '。')
    const grouped = timelineOrder.map(when => ({
      when,
      what: endPeriod([...new Set(timelineMap.get(when)!)].join('、')),
    }))
    // 問診提到多筆時間線時，合成一筆顯示；每個回答各自換行
    const timeline = grouped.length > 1
      ? [{
          when: [...new Set(grouped.map(g => g.when))].join('、'),
          what: grouped.map(g => g.what).join('\n'),
        }]
      : grouped

    const dietAndMeds = [`主食：${pet.currentFood.name}`]
    dietAndMeds.push(/換飼料|換食|新飼料|換零食|換過|改吃/.test(allText) ? '飼主提到近期有更換飲食，請向醫師確認' : '近期未更換飼料或零食')
    dietAndMeds.push(/吃藥|服藥|服用|藥物|保健品|營養品|滴劑/.test(allText) ? '飼主提到有服用藥物／保健品，請向醫師確認品項' : '目前無服用藥物')

    // 把問診中出現的照片描述（AI 回覆）納入摘要
    const photoNotes: string[] = []
    for (let i = 0; i < chat.length; i++) {
      if (chat[i].photoUrl && chat[i + 1]?.role === 'ai') photoNotes.push(chat[i + 1].text)
    }

    // 飼主在對話中問到的問題 ＋ 通用提問
    const ownerQuestions = ownerMsgs
      .filter(t => /？|\?|嗎|要不要|需不需要|會不會|怎麼辦|該怎麼/.test(t))
      .map(t => clip(t, 40))
    const questionsForVet = [
      ...ownerQuestions,
      '這些狀況需要安排哪些檢查？',
      '在家觀察與記錄時要特別注意什麼？',
    ].slice(0, 5)

    const summary: VisitSummary = {
      createdAt: new Date().toISOString(),
      chiefComplaint,
      timeline,
      dietAndMeds,
      photoNotes,
      questionsForVet,
      triageLight: triage.light,
    }
    return summary
  },

  async rewriteOrder(pet, order) {
    await think(1500)
    return {
      explanation: [
        `醫師說明：${pet.name}的血液檢查中，和腎臟有關的數值比去年更高。醫師安排了飲食調整與補充水分，並請你在家幫忙記錄。`,
        `為什麼要換飼料：醫師指定的「${order.newFood.name}」是為腎臟照護設計的飲食。突然換食容易讓貓咪不吃，所以要用 ${order.transitionDays} 天慢慢混入。`,
        `為什麼要皮下輸液：醫師安排每天補充 ${order.fluidMl} ml 水分。操作方式請以醫院示範為準，有疑問請直接問醫院。`,
        `什麼時候回診：${order.recheckInDays} 天後回診，醫師會再檢查血液數值。`,
      ],
      todos: [
        { id: 'food', text: `依換食表餵食（第 1–${order.transitionDays} 天）`, when: '每天早晚' },
        { id: 'fluid', text: `皮下輸液 ${order.fluidMl} ml`, when: '每天一次' },
        { id: 'log', text: '記錄食量與精神', when: '每天晚上' },
        { id: 'recheck', text: '預約回診、複檢血液', when: `${order.recheckInDays} 天後` },
      ],
    }
  },

  // logs 先接進來備用；mock 仍回固定句庫，真實版才會依每日紀錄個人化
  async careTip(pet, day, order, _logs) {
    await think(600)
    const tips = [
      `換食第一天，新飼料只佔四分之一。可以把新舊飼料拌勻，讓${pet.name}慢慢習慣味道。`,
      `如果${pet.name}挑掉新飼料，先別急著加快換食速度，記錄下來回診時告訴醫師。`,
      `輸液前後可以給${pet.name}一點摸摸或喜歡的互動，讓它把這件事跟好的經驗連在一起。`,
      `新飼料比例增加到一半了，留意食量有沒有明顯下降。`,
      `記得每天記錄食量，這些紀錄會在回診時自動整理給醫師。`,
      `換食接近完成，維持固定的餵食時間有助於${pet.name}穩定進食。`,
      `今天開始全部改為${order.newFood.name}。持續記錄，${order.recheckInDays} 天後回診。`,
    ]
    return tips[(day - 1) % tips.length]
  },

  async buildRecheckSummary(pet, order, logs) {
    await think(1500)
    const avg = Math.round(logs.reduce((s, l) => s + l.intakePercent, 0) / Math.max(1, logs.length))
    const fluidDays = logs.filter(l => l.fluidDone).length
    const low = logs.filter(l => l.intakePercent < 60)
    return {
      createdAt: new Date().toISOString(),
      chiefComplaint: `依醫囑回診複檢。診後 ${logs.length} 天的照護紀錄整理如下。`,
      timeline: [
        { when: `第 1–${Math.min(logs.length, order.transitionDays)} 天`, what: `依換食表逐步改為${order.newFood.name}` },
        ...low.map(l => ({ when: `第 ${l.day} 天`, what: `食量降至平常的 ${l.intakePercent}%，系統提醒飼主聯繫醫院${l.note ? `（${l.note}）` : ''}` })),
        { when: `第 1–${logs.length} 天`, what: `平均食量約為平常的 ${avg}%` },
      ],
      dietAndMeds: [`目前主食：${order.newFood.name}`, `皮下輸液 ${order.fluidMl} ml：${logs.length} 天中完成 ${fluidDays} 天`],
      photoNotes: [],
      questionsForVet: ['新飼料的接受度如何判斷？需要調整份量嗎？', '輸液是否需要調整頻率？', `${pet.name}的血液數值與上次相比如何？`],
      triageLight: low.length ? 'amber' : 'green',
    }
  },
}

# CareLoop 毛孩照護圈 Demo

AI for Pets 貓犬 AI 照護應用競賽（照護主題）的 Demo 雛型。
以虛構的 13 歲腎臟病貓「小橘」示範一次完整的照護閉環：

1. 毛孩檔案 → 2. AI 問診對話與照片 → 3. 風險分流燈號 → 4. 就醫前摘要
→ 5. 獸醫視角（輸入醫囑）→ 6. 醫囑白話版 → 7. 照護計畫與份量 → 8. 異常回報與回診摘要

> 本作品提供之資訊僅供輔助參考，不能取代獸醫師之診斷、治療或專業建議。

## 啟動

```bash
npm install
npm run dev      # 開發模式，開啟終端機顯示的網址
npm run build    # 建置到 dist/
```

建議用瀏覽器的手機模擬尺寸（例如 iPhone 14，390 × 844）觀看。

## AI 模式

所有 AI 呼叫都經過 `src/services/ai/types.ts` 的 `AiService` 介面：

| 檔案 | 用途 |
| --- | --- |
| `src/services/ai/mockAi.ts` | 模擬回應（預設），也是錄影用的 Demo 模式 |
| `src/services/ai/liveAi.ts` | 真實版，呼叫後端 `/api/ai`（尚未啟用） |

複製 `.env.example` 為 `.env`，設定 `VITE_AI_MODE=live` 即可切換，畫面程式不需修改。
API 金鑰只能放在後端，不可放進前端。

## 不經 AI 的規則引擎

安全與數字相關的判斷由程式規則負責，結果可預測：

- `src/rules/triage.ts`：紅燈緊急症狀清單（待獸醫顧問校正）
- `src/rules/nutrition.ts`：靜息能量 RER = 70 × 體重^0.75 × 醫師指定係數，與漸進換食表
- `src/rules/anomaly.ts`：診後食量異常偵測

## 設計

色彩變數集中在 `src/styles/tokens.css`：膚橘為主色、桃紅為主要按鈕、醫療資訊區使用中性色，
燈號一律搭配圖示與文字。

## 資料

小橘的病史、數值與醫囑皆為虛構示範資料，不含真實病例或個資。資料只存在瀏覽器 localStorage，
畫面底部「重設 Demo」可清除。

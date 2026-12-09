# LARINA Design System 2.0

品牌：LARINA — Research & Creative Studio。定位為 Human-centered AI Researcher & Developer；身分敘述搭配實際學歷與研究原型狀態，避免推定正式任職或臨床成果。

## 視覺與內容

人本編輯式設計、成熟產品操作與創意工程。首頁先交代身分、作品與證據，再提供可操作實驗及近況。保留插畫頭像、研討會照片、論文與原有案例；作品縮圖使用真實公開介面，沒有截圖的研究採明確的文字封面。

## Tokens

單一來源：`static/css/studio.css`。

| 類別 | 設定 |
| --- | --- |
| Background / Surface | `#F7F6F2` / `#FFFFFF` |
| Ink / Muted | `#252925` / `#5F6861`，比建議的灰色略深以維持對比 |
| Brand / Accent | `#829986` / `#344C3B` |
| Lilac / Sand | `#C5B6D4` / `#D8BCA5` |
| Border / Wash | `#DCE0DA` / `#EDF0E9` |
| 字體 | Inter / Manrope / Noto Sans TC / 系統中文字體；編輯標題 Newsreader / Georgia；程式 JetBrains Mono / Consolas |
| 字體載入 | 不依賴外部字體請求；未安裝建議字體時使用完整 fallback |
| 字級 | 本文 1rem，標題 `clamp()`；狀態／日期／標籤保留獨立層級 |
| 間距 | .5、1、1.5、2、3、5rem |
| 圓角 | 共用 6px；dialog 10px |
| 動態 | 180ms 互動、320ms 一般變化；不以動畫隱藏正文 |
| Z-index | Header 20、reading progress 21、filter drawer 30、toast 80；dialog 使用瀏覽器 top layer |
| Focus | 2px 明確外框與 5px offset；原生控制項至少 44px 高 |

Light、Dark、System 均以 semantic token 運作。偏好在首次繪製前讀取，storage 不可用時仍可操作。閱讀模式加大案例正文並簡化側欄；減少動態同時尊重 OS 偏好與手動設定。

## 元件與響應式

共用專案卡、旗艦雙欄卡、狀態標籤、分段選擇器、dialog、drawer、toast、證據 details、引用複製與 fallback。桌面導航保留七個主要目的地；900px 以下使用按鈕展開，640px 以下 filter drawer 支援 Escape、Tab 循環及焦點還原。320–1920px 的實測範圍詳見 TEST_REPORT。

## 可及性

語意標題、skip link、表單 label、原生 dialog 焦點圈限、關閉還原、鍵盤搜尋、SVG 的文字替代控制、圖表表格替代、不只以顏色表示狀態。axe 掃描不等於完整 WCAG 2.2 AA 人工稽核，未宣稱認證。

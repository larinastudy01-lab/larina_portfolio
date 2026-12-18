# Larina Portfolio V2 實際測試報告

日期：2026-12-18（Asia/Taipei）。對象為本機 `feature/larina-portfolio-v2` 與正式 `/larina_portfolio/` 子路徑靜態匯出。**本報告記錄發布前的開發驗收；當時 V2 尚未推送或部署。Supabase 與郵件服務尚未建立，沒有真實雲端登入、寄信或外部資料庫變更。** 正式發布由後續 Pages workflow 執行，另以 `scripts/test_deployment.cjs` 驗證正式網址。

## 已執行與結果

| 檢查 | 實際結果 | 證據／工具 |
| --- | --- | --- |
| 來源與舊功能 | 14 件作品、7 個研究方向、1 筆學術紀錄、6 筆歷程、3 篇筆記保留；原始 JSON、照片、插畫、PDF 與公開筆記 SHA-256 一致 | `reports/v2-baseline.json`、Python 測試 |
| 基準連結盤點 | 44 個既有路由變體；22 個外部 URL 盤點當時全部 HTTP 200 | `scripts/audit_v2.py`、`reports/v2-baseline.json` |
| Python 邊界與回歸 | 14 項通過；含各發布／權限組合、未來日期、私人搜尋排除、安全渲染、無關範例不套入新作品、來源雜湊與金鑰拒絕 | `python -m unittest discover -s tests -v` |
| 路由與來源資源 | 原 30 頁、66 個本機連結／資源、404、尾斜線、JSON 擴充通過；新路由另由 V2 與建置測試覆蓋 | `verify.py` |
| 靜態建置 | 44 頁及 404；81 個本機頁面／圖片／CSS／JS／資料 URL 與錨點通過 | `build_pages.py` |
| CMS 遷移與撤稿 | 實際匿名 PostgreSQL Seed 快照：完整遷移 44 頁、撤稿 41 頁、空 CMS 20 頁全部建置成功；已撤稿作品／Garden 別名不留舊檔與搜尋紀錄 | `reports/v2-static-migration.json`、`scripts/test_snapshot_build.py` |
| 雙語 | 離線版 1156 段文字、1408 筆雙語字典；CMS Seed 版 1152 段文字通過。作者自行輸入的未翻譯內容可保留原文 | `translation_audit.py` |
| 既有 JS 回歸 | 語言切換／偏好／Storage 失效／動態表單值；9 個影音連結、PDF、圖片與時間戳通過 | `test_i18n.cjs`、`test_previews.cjs` |
| PostgreSQL 安全 | 15 項通過：實際三份 Migration、pgcrypto、重複 Seed、匿名／一般登入者／管理員／服務角色、RLS、密碼及 Rate Limit、MFA | `reports/v2-database.json` |
| Edge 契約 | 12 項通過：真實 handler 的 CORS／輸入／限流／收件狀態／單一伺服器收件者／管理授權／回覆目標／寄送失敗／密碼拒絕／重建排隊／分析限制 | `reports/v2-edge-contracts.json` |
| Chrome 公開頁面 | 93 項通過，含 9 頁 × 9 寬度的 81 個溢出檢查；雙語、舊 14 作品、閱讀深連結、鍵盤、減少動態、CV、離線未設定狀態及 XSS | `reports/v2-browser.json` |
| Studio UI 契約 | 11 項通過：登入、真實回應計數、草稿區塊／自存、預覽、九寬度、17 模組、回覆預覽、重建失敗、登出、MFA、閒置重載清除 Session | 同上；明確 HTTP fixture |
| axe 自動規則 | 8 個公開／登入頁面與後台編輯器，共 9 處零 violations；選定 WCAG 2/2.1/2.2 A/AA 規則 | 同上；不是完整 WCAG 人工審核 |
| 程式檢查 | JavaScript 語法、Edge TypeScript 5.9.3 strict、Git whitespace 檢查通過 | Node／tsc／git diff --check |

本次 Chrome 檢查沒有未捕捉 JavaScript 例外。公開 93 項與 Studio 11 項合計 104 項；不要再把其中包含的 RWD／axe 重複相加。

## 安全測試的範圍

資料庫測試執行真正 PostgreSQL WASM（PGlite 0.6.3）與 pgcrypto，Auth UID／JWT 與 Storage schema 為隔離夾具。測試確認匿名無法取得私人、草稿、未到期、收件、修訂、私人規劃或雜湊；一般帳號不能自授管理角色；密碼須在伺服器端 bcrypt 驗證；強制 MFA 後拒絕無 AAL 或 aal1 Token。

Edge 契約執行真實 TypeScript handler，HTTP 依賴為受控 fixture，**沒有聯絡 Resend、沒有寄信、沒有觸發 GitHub 部署**。後台 Chrome 測試同樣是明確標示的 HTTP fixture，不是雲端 Auth／CRUD／MFA 或投遞成功的證據。未提供假後端作為正式功能。

靜態公開建置只用 Publishable Key 與匿名 RLS，禁止 Service Role Key。已公開過的內容改私人後，須成功重建移除靜態頁／索引／Metadata；既有公開素材、Git 歷史與外部快取不會因 RLS 消失。

## 視覺證據

九種寬度：375、390、430、768、834、1024、1280、1440、1920px。截圖位於 [reports/rwd](reports/rwd/)，包含：

- [手機首頁](reports/rwd/home-375.png)、[平板首頁](reports/rwd/home-834.png)、[桌面首頁](reports/rwd/home-1440.png)。
- [Journal](reports/rwd/journal-390.png)、[閱讀頁](reports/rwd/reader-390.png)、[Idea Garden](reports/rwd/ideas-390.png)、[Contact](reports/rwd/contact-390.png)。
- [管理登入](reports/rwd/admin-login-390.png)、[手機編輯器（HTTP fixture）](reports/rwd/admin-editor-contract-390.png)、[桌面編輯器（HTTP fixture）](reports/rwd/admin-editor-contract-1440.png)。

已人工檢視首頁、讀者與編輯器代表截圖，並修正插畫遮住照片說明。自動溢出檢查不能取代每種真實裝置的視覺／觸控驗收。

## 最後一輪本機效能

Lighthouse 13.7.0、Chrome 159、localhost 靜態首頁，2026-12-18 08:19（Asia/Taipei）。手機採預設模擬；桌面 1440×1000。記錄最後一次結果，沒有挑選最高分。

| 指標 | 手機 | 桌面 |
| --- | ---: | ---: |
| Performance | 99 | 100 |
| Accessibility | 100 | 100 |
| Best Practices | 100 | 100 |
| SEO | 100 | 100 |
| LCP | 1.805 秒 | 0.425 秒 |
| CLS | 0 | 0 |
| TBT | 69.3 ms | 0 ms |

摘要：[reports/v2-lighthouse.json](reports/v2-lighthouse.json)。仍有圖片尺寸、共用 CSS、快取與縮減 JS 的改善建議。這些數字不代表正式 GitHub Pages 網路效能；沒有實際使用者 INP，不能以 TBT 代替。

## 雲端與人工待驗

專用 Supabase 建立後須驗證：真正管理員登入／MFA、文章新增／發布／排程／Unlisted／Private／密碼／封存、構想私人規劃及轉作品、所有管理 CRUD、重新整理持久化、實際媒體上傳／私人下載／Signed URL 到期、匿名與一般帳號 RLS 閘道、聯絡表單至私人收件、Resend 通知與回覆、失敗重試、GitHub Actions 重建與正式深連結。只用管理員確認的測試收件地址。

實體 iOS Safari／Android／Firefox、螢幕閱讀器、200% 縮放與完整人工 WCAG、遠端 CI、正式站效能均未在本次執行。沒有對外部作品重跑研究、臨床或生產資料庫測試。

重跑方式與固定工具版本見 [QA_SETUP.md](QA_SETUP.md)。設定、部署與回復見 [SUPABASE_SETUP.md](SUPABASE_SETUP.md)、[EMAIL_SETUP.md](EMAIL_SETUP.md)、[DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)、[MIGRATION_GUIDE.md](MIGRATION_GUIDE.md)。


## Linux 發布檢查修正

第一次 Pages CI 在內容完整性測試停止，未執行部署。原因是 Windows checkout 使用 CRLF，Linux checkout 使用 LF；以 `data/assets.json` 的 Git 基準確認兩者僅換行不同。保留原始 byte SHA-256，另從不可變的 `62592aa` Git blob 增補 UTF-8 文字的 LF SHA-256；圖片與 PDF 仍嚴格比對 bytes。測試保留，不略過或刪除，並以乾淨 Git archive checkout 重跑驗證。

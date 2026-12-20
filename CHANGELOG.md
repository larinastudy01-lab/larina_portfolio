# Changelog

## V8.1 — Database Integration（2026-12-20）

- 修正 Footer 中介視窗沒有登入欄位，改為共用真實 Auth 表單，加入顯示密碼、Loading、明確錯誤、重試與元件失敗備援。
- 以 `static/config/supabase.json` 集中兩項公開設定，原 Pages workflow 支援由設定檔自動建置，Client 只初始化一次。
- 強化專案分開的 Session、Token 更新、未授權處理、密碼重設錯誤與登入到期時未儲存內容保留。
- 產生可直接貼入 SQL Editor 的完整交易式安裝檔，沿用四份 Migration、RLS、私人媒體與三篇原文；可重跑且不覆寫已修改文章。
- 公開資料載入失敗提供重試，正式連線後不回退至可能已下架的離線文章。
- 更新繁體中文逐步設定及測試紀錄。本人尚未建立專案，真實雲端驗收維持 BLOCKED。

## V8.0 — Journal Studio（2026-12-20）

- 以 V7.3 Carousel 原稿更新正式 `/home/`，保留六頁 Hash 導覽、13 件新版作品詳情、工作經驗、生活興趣、互動展示與輪播。
- 原圖去重拆出為 91 個快取資源，保留既有必要檔案與舊路由。
- 移除游標開關並預設桌面小魚；修正獨立動畫按鈕及輪播生命週期。
- 加入 Little Journal metadata 分頁、獨立閱讀頁、分享、目錄、閱讀進度、參考資料與三篇完整來源文章。
- 加入 Supabase Auth／RLS 工作室、Quill 富文字、獨立雲端編輯草稿、手動發布、衝突保護、媒體庫、版本、分類標籤與非破壞式文章匯入／匯出。
- 新圖片置於 private bucket，只有公開文章引用的圖片可供匿名短效讀取。
- 完成遷移、設定與繁體中文使用文件；新增 Python、PostgreSQL／RLS 與瀏覽器驗證。
- 專用 Supabase 尚未設定，正式雲端登入、Storage 與跨裝置驗收為 BLOCKED；聯絡表單只預覽，不宣稱已送出。

## 2.1.0 — 2026-12-18 · Larina Portfolio V2

### GitHub Pages 發布

- 依使用者指示更新原正式網址，以 fast-forward 保留完整提交紀錄，經既有 Pages workflow 建置及部署。
- 發布前正式站版本為 `835d498`，保留 `pages-before-v2-20261218` 回復標記；本機開發基準 `62592aa` 另保留。
- 新增正式站唯讀 smoke test：深連結、14 件作品、資源、雙語、手機／桌面、Sitemap、404，以及未設定的後台／聯絡狀態。實際發布成功以 Actions 與正式站測試為準。
- 此次發布不設定 Supabase、郵件、GitHub Secrets 或外部排程。

### QA、遷移演練與交付階段

- 新增可重跑 Python／PostgreSQL／Edge／Chrome／撤稿建置測試、RWD 截圖及機器報告。
- 完整遷移、撤稿、空 CMS 三種建置通過；CI 的測試夾具與作者原文不依賴雲端設定。
- 最後一輪 localhost Lighthouse：手機 99、桌面 100；兩者 CLS 0，其餘三類分數均 100。正式網路與雲端整合另驗。
- 更新 README、設定／安全／部署／遷移／需求對照與測試文件；專用 Supabase、寄件網域與服務 Secrets 尚待管理員建立。
- 開發驗收階段未推送或部署，未寄測試郵件，未變更任何外部資料庫或排程。

### 公開網站與 Studio 整合階段

- 珍珠白／乾燥玫瑰／霧藍首頁與 11 個可管理區塊；根網址直接顯示作品集，原插畫入口移至可選 `/welcome/`，研究循環圖保留於 Research。
- Journal／Ideas 的公開列表、深連結、雙語、安全區塊、公式／程式高亮與私人權限閱讀接口。
- 17 個 Studio 模組、真實 Auth／MFA、草稿自存、預覽與修訂、媒體／收件／首頁／履歷／安全匯出。
- 公開 CMS 快照與預渲染 SEO、四種 CV、公開搜尋、有效作品欄位與來源圖片；保留原 14 件作品、研究、學術紀錄與全部素材。
- 驗證：44 頁及 404、81 個本地 URL、14 項 Python、93 項公開瀏覽器與 11 項後台 HTTP 契約、九種尺寸及九處 axe 掃描通過。
- 修正撤稿後 Lab 舊連結、離線文章連結、MFA 空 claim、閒置重載、圖片圖說重疊與已停用公告殘留。

### 資料庫與安全後端階段

- 新增版本化 Supabase Migration、共用雙語內容、獨立發布／閱讀權限、管理員角色與強制 MFA。
- 私人構想、收件、密碼雜湊、修訂與稽核隔離；私人 Storage 與短效附件。
- 五個 Edge Functions：聯絡驗證／限流／冪等、密碼文章、管理員回覆、Actions 重建與選擇性彙總分析。
- 冪等匯入 43 筆既有／明示構想內容、11 個首頁區塊、4 筆原公告，原始資料與素材未覆寫。
- 驗證：15 項實際隔離 PostgreSQL／pgcrypto 檢查、12 項 Edge HTTP 契約、TypeScript strict 通過。
- 尚無專用 Supabase 與寄件服務，未執行雲端 Migration、真實登入或郵件投遞。

## 2.0.0 — 2026-12-09

### Added

- Research & Creative Studio 資訊架構、六大核心案例與 14 件公開作品的資料整合。
- 全站 Command Center、公開資料搜尋、最近操作、來源問答面板、三種主題、四種瀏覽視角、閱讀與減少動態設定。
- Projects Explorer 的 Grid/List/Featured、複合篩選、排序、query URL 與手機抽屜。
- Research Universe、Skill Evidence Map、六種合成資料 Lab、公開 Garden、backlinks、Now 與 Changelog。
- Academic／Engineering 履歷預覽與列印、APA/BibTeX 複製及無 clipboard 權限時的文字 fallback。
- Markdown 公開條件、搜尋排除草稿、取消發布後的乾淨匯出、不安全 Markdown URL 防護。
- 八份設計／架構／維護／驗證／規劃文件、公開內容測試與可重跑的瀏覽器／效能腳本。

### Changed

- 首頁改為 sage 色系的編輯式版面，EF Forest 使用旗艦卡片與公開真實截圖。
- 共用樣式集中於 semantic tokens；依頁載入 Lab、研究圖與作品探索器程式。
- 預設中文直接渲染 HTML，保留 script JSON、code、篩選值與可逆前端語言切換。
- 照片及頭像使用衍生 WebP，取消全站大型花朵預載與阻擋式裝飾轉場。

### Fixed

- 搜尋欄原生 Escape 清除行為攔截 dialog 關閉。
- Lab 公式的小螢幕水平溢出與可捲動區域鍵盤焦點。
- 深色模式舊變數、部分文字對比、搜尋與語言切換按鈕的可及名稱。
- 子路徑 JSON 搜尋入口、尾斜線路由、篩選值遭翻譯改變及重建後舊發布頁殘留。

### Preserved

- 個人／研究／學歷原始資料、既有案例全文、PDF、照片、SVG、影音與原始素材。
- 既有公開路由、GitHub Pages 匯出與兩件下架作品的非公開狀態。

### Known limitations

- 正式履歷 PDF、公開 Email、詳細個人分工及部分研究 metadata 待補。
- 完整 3D、真正 AI RAG 後端與進階 Garden／Obsidian 功能仍為規劃。
- 本次驗證為本機 Chrome 與靜態匯出；未宣稱遠端發布、臨床效度或完整跨瀏覽器認證。


## Linux 發布檢查修正

第一次 Pages CI 在內容完整性測試停止，未執行部署。原因是 Windows checkout 使用 CRLF，Linux checkout 使用 LF；以 `data/assets.json` 的 Git 基準確認兩者僅換行不同。保留原始 byte SHA-256，另從不可變的 `62592aa` Git blob 增補 UTF-8 文字的 LF SHA-256；圖片與 PDF 仍嚴格比對 bytes。測試保留，不略過或刪除，並以乾淨 Git archive checkout 重跑驗證。

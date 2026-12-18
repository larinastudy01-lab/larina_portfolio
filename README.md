# Larina Portfolio V2

Research · Creativity · Life。基於原有 Flask / Jinja / JSON / Vanilla JavaScript 專案升級，保留 GitHub Pages、14 件作品、7 個研究方向、學術紀錄、跨域旅程、照片、插畫、PDF 與既有連結。

新版加入粉彩編輯式首頁、Larina Journal、Idea Garden、四種履歷視角，以及具有 17 個管理模組的 Larina Studio。資料庫採 Supabase Auth / PostgreSQL / RLS / Storage，聯絡與郵件由 Edge Functions 處理。

**本版已通過本機驗收，使用 GitHub Pages 發布；Supabase 專案與郵件服務尚未建立。** 實際發布結果以 Pages workflow 的部署狀態為準。 未設定時公開內容可閱讀，登入與聯絡送出停用，不會假裝儲存或寄信成功。完整證據與雲端待驗項目見 [測試報告](TEST_REPORT.md)。

## 本機啟動

Python 3.11 以上；本次使用專案既有 `.venv`。正式網站不需要 Node 或 npm 建置。

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

開啟 http://127.0.0.1:5000/home/；管理入口 http://127.0.0.1:5000/admin/。根網址直接進入作品集，原插畫入口保留於 `/welcome/`。

靜態匯出與正式子路徑預覽：

```powershell
.\.venv\Scripts\python.exe build_pages.py --base-url https://larinastudy01-lab.github.io/larina_portfolio
.\.venv\Scripts\python.exe scripts/serve_preview.py
```

開啟 http://127.0.0.1:5070/larina_portfolio/home/；停止伺服器按 Ctrl+C。`_site/` 是生成檔，不提交 Git。

## 內容與管理操作

- Supabase 尚未設定時，以原有 `data/*.json`、`content/notes/*.md` 與新增的 `data/v2_content.json` 提供唯讀公開內容。
- 建立專用 Supabase 專案後，執行三份 Migration 與冪等 Seed，再安全授權管理員。先讀 [Supabase 設定](SUPABASE_SETUP.md) 與 [管理員操作](ADMIN_SETUP.md)。不要使用其他研究專案的資料庫。
- Studio 管理文章／作品／研究／發表／構想／里程碑、媒體、首頁、履歷、個人公開資料、私人收件、備份與安全設定。新內容預設私人草稿；發布狀態與閱讀權限分開。
- 文章與構想可填中英文、預覽、版本還原、Markdown 匯出；私人構想規劃另表保存。公開內容搜尋不包含私人、草稿、Unlisted 或未到期資料。
- 儲存資料庫後，Journal／Ideas 可讀取最新資料。作品案例、履歷與 SEO 靜態頁需重建 Pages；排入重建不代表部署成功。
- 聯絡表單會區分「私人收件匣已收件」與「通知已交付郵件供應商」。寄送前先完成 [郵件設定](EMAIL_SETUP.md)。通知收件者只能由伺服器 Secrets 指定。
- CV 可列印另存 PDF，也可上傳允許公開的正式 PDF；未提供的經歷、聯絡方式與研究資訊保持空白。

## 檔案與文件

| 位置 | 用途 |
| --- | --- |
| `app.py`、`content.py`、`cms.py` | 路由、既有內容、公開 CMS 快照與安全渲染 |
| `templates/`、`static/css/v2.css` | 共用設計、公開頁面與響應式版面 |
| `static/js/admin.js`、`cms-client.js`、`blocks.js` | Studio、真實 Auth/REST、區塊編輯與閱讀 |
| `supabase/migrations/`、`supabase/seeds/` | 版本化資料庫、RLS、MFA 與來源遷移 |
| `supabase/functions/` | 聯絡、密碼文章、回覆、重建、匿名彙總統計 |
| `build_pages.py`、`.github/workflows/pages.yml` | 匿名公開快照、預渲染與 Pages 部署 |
| `tests/`、`scripts/test_*.cjs`、`reports/` | 可重跑測試、機器報告與九種尺寸截圖 |

[架構](ARCHITECTURE.md) · [管理員設定](ADMIN_SETUP.md) · [Supabase](SUPABASE_SETUP.md) · [郵件](EMAIL_SETUP.md) · [遷移／備份／回復](MIGRATION_GUIDE.md) · [安全](SECURITY.md) · [部署](DEPLOYMENT_GUIDE.md) · [測試](TEST_REPORT.md) · [QA 操作](QA_SETUP.md) · [版本紀錄](CHANGELOG.md) · [需求對照](IMPLEMENTATION_REPORT.md)

## 基本檢查

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
.\.venv\Scripts\python.exe verify.py
.\.venv\Scripts\python.exe translation_audit.py
```

瀏覽器、實際隔離 PostgreSQL、Edge 契約與撤稿建置驗證見 [QA_SETUP.md](QA_SETUP.md)。這些本機檢查不代表雲端 Auth、Storage 或郵件投遞已驗收。

## 發布與回復

正式網站沿用 https://larinastudy01-lab.github.io/larina_portfolio/home/ 。V2 發布後管理入口為同一前綴的 `/admin/`；當前正式站是否已有 V2，以 Actions 成功部署為準。

合併已驗證分支至 `main` 會執行 Pages workflow。先完成 [部署步驟](DEPLOYMENT_GUIDE.md) 與外部設定；也可先發布唯讀版。保留升級前基準 `62592aa`，回復網站時以 Git revert 或基準版本建立回復分支，再重跑 Pages。不要以刪除 Supabase 資料庫作為網站程式回復方式。

已公開內容改私人後，需成功重建才能移除靜態頁、搜尋索引與 Metadata；外部快取、Git 歷史與已下載檔案無法透過 RLS 撤回。細節見 [遷移說明](MIGRATION_GUIDE.md)。

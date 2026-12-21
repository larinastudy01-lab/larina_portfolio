# Larina’s Little Universe · V8.1 Database Integration

以本人提供的 V7.3 Carousel HTML 整合正式作品集，保留奶油白與粉彩品牌、六個獨立 Hash 分頁、作品詳情、互動遊戲、投影片輪播、工作經驗與聯絡預覽。桌面預設小魚游標，已移除游標切換開關；獨立動畫開關仍保留。

正式網站：<https://larinastudy01-lab.github.io/larina_portfolio/home/>。沿用原 Repository、`main` 與既有 GitHub Pages Actions。

Little Journal 新增獨立閱讀頁與文章工作室，採 Quill 富文字、Supabase Auth／PostgreSQL／RLS／Storage。自動儲存獨立的雲端編輯草稿，公開版本須手動確認發布；不需每篇重建網站。三篇原文完整保留，含 V7.3 摘要、舊 Repository 的較長正文、原日期、標籤與參考資料。

專用 Supabase 已完成建表及三篇原文遷移，公開端直接讀取雲端。管理者仍須在 Dashboard 建立本人帳號並授權；沒有模擬登入或發布。連線僅管理 Journal，其他頁面沿用既有檔案資料。專用專案的實測及剩餘操作見[正式啟用進度](docs/SUPABASE_ACTIVATION_STATUS.md)，V8.1 原始部署紀錄見[串接報告](docs/V8.1_DATABASE_INTEGRATION_REPORT.md)。

## 本機執行

Python 3.11 以上；正式建置不需 Node／npm。

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

開啟 `http://127.0.0.1:5000/home/`，文章為 `/home/#journal`，後台為 `/home/#studio`。Footer 右側「···」直接開啟完整登入表單，包含顯示密碼、錯誤提示及重試；元件載入失敗亦保留明確備援。原 V2 管理模組保留於 `/admin/`，供既有進階帳號／MFA 操作。

靜態匯出與 Pages 子路徑預覽：

```powershell
.\.venv\Scripts\python.exe build_pages.py --base-url https://larinastudy01-lab.github.io/larina_portfolio
.\.venv\Scripts\python.exe scripts/serve_preview.py --port 5071
```

開啟 `http://127.0.0.1:5071/larina_portfolio/home/`。`_site/` 為生成檔，不提交 Git。

## 編輯與後端

先讀[工作室指南](docs/JOURNAL_STUDIO_GUIDE.md)與[Supabase 設定](docs/SUPABASE_SETUP.md)。新專用資料庫可直接貼上完整 [SQL Editor 安裝檔](supabase/journal_studio_setup.sql)，整份可重跑；保留原四份 Migration，沒有另建重複系統。Seed 不覆寫既有 ID／Slug；角色只能從受保護的 `admin_roles` 授權，不開放訪客註冊。

只需在 [唯一公開設定檔](static/config/supabase.json) 填入 `url` 與 `publishableKey`，提交後原 Pages workflow 自動重建。資料庫及管理帳號須先依教學建立。前端只接受 `sb_publishable_...`，不得放入 Service Role／Secret Key。

新圖片儲存於 private 的 `journal-media`；文章以穩定媒體 ID 引用。只有已公開文章的圖片可簽發短效讀取連結，下架後不再簽發，舊連結最多仍有效 5 分鐘。私人與草稿正文、圖片、修訂與工作草稿不對一般訪客開放。

Settings 提供 JSON 匯出、預覽匯入與本機舊原型匯出。預設匯入私人草稿，依 ID／Slug 去重，不清除原資料。圖片二進位檔需另行備份；跨專案媒體與完整工作草稿復原請用資料庫／Storage 備份。

目前聯絡表單保留附件選擇、驗證與預覽，未設定送信端點時不會寄送或宣稱成功。既有 Edge 郵件與通知設定見 [EMAIL_SETUP.md](EMAIL_SETUP.md)；本次沒有重新設定外部排程。自動化通知唯一收件者仍為 `larina.study02@gmail.com`，CC／BCC 空白，與管理者帳號授權分開。

## 檔案

| 位置 | 用途 |
| --- | --- |
| `content/universe.html`、`static/css/universe.css`、`static/js/universe-*.js` | V7.3 原稿的頁面、樣式與互動 |
| `universe.py`、`app.py`、`build_pages.py` | V8 路由、離線公開資料與 Pages 匯出 |
| `static/js/journal-public.js`、`journal-studio.js`、`cms-client.js` | 閱讀、文章管理與真實驗證／HTTP |
| `static/css/journal-studio.css`、`static/vendor/` | 響應式閱讀／編輯介面、Quill／DOMPurify 與授權 |
| `static/images/v73/`、`data/v73_assets.json` | 91 張去重原圖與完整性清單 |
| `data/journal_seed.json`、`supabase/seeds/journal_v8.sql` | 三篇完整原文、日期、分類標籤與參考資料 |
| `supabase/migrations/202612200001_journal_studio.sql` | 工作草稿、媒體、RLS、分類替換與分頁 API |
| `scripts/import_v73.py`、`seed_journal_v8.py` | 指定原 HTML 的可重跑遷移工具 |
| `tests/test_v8.py`、`scripts/test_v8_*.cjs`、`reports/v8/` | 原文／安全邊界、實際 PostgreSQL、瀏覽器與截圖 |

舊模板、14 件既有作品、原圖／PDF／影片與原功能路由保留，不強制重建整個專案。V7.3 清單為 13 件作品；FitPlay 仍保留於原路由。

## 驗證

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
.\.venv\Scripts\python.exe verify.py
.\.venv\Scripts\python.exe translation_audit.py
```

瀏覽器測試需既有 `tmp/browser-tools` 的 Playwright 與 Chrome，資料庫測試需 `tmp/v2-vendor` 的 PGlite／pgcrypto；套件位置與準備方式可參考 [QA_SETUP.md](QA_SETUP.md)，不影響正式網站建置。

```powershell
node scripts/test_v8_database.cjs
# 另一個終端先啟動上述 5071 預覽伺服器
node scripts/test_v8_browser.cjs
```

Studio 的 HTTP fixture 只驗證 UI 契約；雲端 Auth／Storage、收信及跨裝置驗收仍需真實 Supabase 設定，明列 BLOCKED。未執行項目不標示 PASS。

## 發布與回復

提交 `main` 後執行既有 Pages workflow。部署結果以 Actions 成功執行及正式 HTTP／瀏覽器驗證為準。維持原 `/home/`，不另建 Repository、不 force push。

回復基準 `68a0605`；在回復分支 revert 本次 Commit，測試、合併後重跑 Pages。先備份 Supabase／Storage，不以刪除資料庫或清除 LocalStorage 作程式回復。

本次完整差異、檔案清單、測試、限制、Commit 與部署證據見 [V8.0_MIGRATION_REPORT.md](docs/V8.0_MIGRATION_REPORT.md)。原架構文件與 V2 報告保留為歷史參考。

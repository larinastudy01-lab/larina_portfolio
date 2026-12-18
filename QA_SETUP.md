# 可重現的本機驗收

測試工具放在被忽略的 `tmp/`；正式網站使用已附授權的 KaTeX 0.16.22 與 highlight.js 11.11.1 靜態檔，沒有 npm 執行依賴。

安裝本次使用的固定工具版本（Node 24；需要網路）：

```powershell
npm install --prefix tmp/browser-tools --no-audit --no-fund playwright@1.65.2 axe-core@4.14.1 lighthouse@13.7.0
npm install --prefix tmp/v2-vendor --no-audit --no-fund @electric-sql/pglite@0.6.3 typescript@5.9.3
```

瀏覽器腳本使用 Windows Chrome 的標準路徑；其他作業系統先調整 `scripts/test_v2_browser.cjs` 的 `executablePath`。不讀取日常瀏覽器 Profile。

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
.\.venv\Scripts\python.exe verify.py
.\.venv\Scripts\python.exe translation_audit.py
node test_i18n.cjs
node test_previews.cjs
node scripts/test_database.cjs
node scripts/test_edge_contracts.cjs
.\.venv\Scripts\python.exe scripts/test_snapshot_build.py
```

資料庫測試執行實際 SQL／pgcrypto／RLS，Auth 與 Storage schema 是隔離夾具；不連線正式資料庫。它產生匿名 Seed 快照，再由建置測試驗證完整遷移、撤稿與空 CMS。最後恢復正常唯讀匯出。

Edge 使用真實 TypeScript handler，HTTP 依賴為明確測試夾具；不呼叫 Resend 或 GitHub、不寄信。型別檢查：

```powershell
node tmp/v2-vendor/node_modules/typescript/bin/tsc --noEmit --strict --allowImportingTsExtensions --module esnext --moduleResolution bundler --target es2022 --lib es2022,dom tests/deno-globals.d.ts supabase/functions/_shared/service.ts supabase/functions/contact/index.ts supabase/functions/article-access/index.ts supabase/functions/mail-reply/index.ts supabase/functions/publish-site/index.ts supabase/functions/analytics/index.ts
```

瀏覽器驗收需先建置，在另一終端執行靜態預覽：

```powershell
.\.venv\Scripts\python.exe build_pages.py --base-url https://larinastudy01-lab.github.io/larina_portfolio
.\.venv\Scripts\python.exe scripts/serve_preview.py
# 另一個終端：
node scripts/test_v2_browser.cjs
```

報告與截圖寫入 `reports/v2-*.json`、`reports/rwd/`。後台 UI 測試用明確 HTTP fixture；這不是上線可用的假後端，也不作為真實雲端登入／寄送的證據。測試若失敗回傳非零 Exit Code，應修正原因後重跑。

正式服務待專用 Supabase 建立後另驗：真實登入／MFA、CRUD 與排程、RLS 閘道、私人附件下載及過期、私人收件、Resend 通知與回覆、Actions 重建，以及實體手機與輔助科技。

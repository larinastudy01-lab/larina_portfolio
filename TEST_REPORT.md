# Portfolio 2.0 測試報告

日期：2026-12-09（Asia/Taipei）。測試對象為本機程式及以正式 `/larina_portfolio/` 子路徑提供的靜態匯出。沒有執行遠端 GitHub Actions，也沒有驗證正式網路部署。

## 環境與工具

Windows、專案 Python 3.14.4、Flask 3.1.3、Markdown 3.11.4、PyYAML 6.0.4、Node 24.15.0、既有 Chrome 158.0.0.0、Playwright、axe-core、Lighthouse 13.7.0。瀏覽器為隔離且未登入的 headless profile；沒有存取使用者的日常瀏覽器資料。

完整本機證據位於忽略目錄 `tmp/qa/`；精簡可保留記錄位於 `reports/verification.json`。

## 已執行結果

| 檢查 | 預期 | 實際 | 結果 |
| --- | --- | --- | --- |
| Flask 路由與資源 | 新舊頁面、尾斜線、404、資料延伸均正常 | 30 頁、56 個本地入口／資源；自訂 404、POST 禁用、草稿排除通過 | PASS |
| 靜態匯出 | 正式子路徑、字典／索引、頁面與錨點可解析 | 30 頁及 404，60 個本地 URL 通過 | PASS |
| 取消發布清理 | 重建不保留舊生成筆記 | 建立 sentinel 後重建，確認生成頁已移除 | PASS |
| 翻譯覆蓋 | 新舊渲染文字均有對照或明確保留識別碼 | 1105 段文字、1287 筆字典 | PASS |
| 公開內容安全 | 私人筆記／草稿不進 adapter 與搜尋、Markdown 協定安全、初始語言不改 JSON/code/value | 5 項 unittest 通過 | PASS |
| UCB1 邊界 | 零次數、不合法輸入、總次數、公式、探索優先、同分規則正確 | 6 項邊界檢查通過 | PASS |
| 既有語言／預覽回歸 | 可逆切換、storage 失效、輸入保留與外部資源辨識 | `test_i18n.cjs`、`test_previews.cjs` 通過 | PASS |
| Chrome E2E | 搜尋、焦點、主題、模式、篩選、研究圖、Lab、Garden、Lightbox、CV 均可操作 | 79 項通過；零 pageerror、零失敗站內資源請求 | PASS |
| 補充檢查 | 中文值不被翻譯改寫、Enter 進案例、Tab 圈限、System 深色、深色 axe、無 JS | 8 項通過 | PASS |
| 響應式 | 320、375、390、430、768、1024、1440、1920px 不產生整頁水平溢出 | 八個主要頁面 × 八種寬度，64 個組合通過，含於 79 項 E2E | PASS |
| axe | 淺色主要頁面及深色手機符合已選 WCAG 2/2.1/2.2 A/AA 自動規則 | 淺色 8 頁、深色手機 3 頁，零 violations | PASS |
| 語法與 diff | Python 編譯、新增 JS 語法、Git whitespace 檢查通過 | 通過；Git 換行格式提示不屬 diff 錯誤 | PASS |
| 常見金鑰格式 | 待提交來源不含常見 OpenAI／服務角色 JWT 格式 | 未發現符合模式的值；不代表全面秘密稽核 | PASS |

79 項 E2E 與 8 項補充檢查合計 **87 項瀏覽器檢查**。表格中包含的響應式與 axe 子項不再重複相加。

## 效能實測

對匯出首頁 `http://127.0.0.1:5070/larina_portfolio/home/` 執行 Lighthouse。手機採 Lighthouse 預設模擬；桌面為 1440×1000、1× CPU 與設定的桌面網路模型。最後一輪獨立量測如下（2026-12-09 23:08 Asia/Taipei）：

| 指標 | 手機 | 桌面 |
| --- | ---: | ---: |
| Performance | 96 | 100 |
| Accessibility | 100 | 100 |
| Best Practices | 100 | 100 |
| SEO | 100 | 100 |
| LCP | 1.397 秒 | 0.517 秒 |
| CLS | 0 | 0 |
| TBT | 208.5 ms | 53.8 ms |

先前修正後量測曾為手機／桌面四項均 100；保留最後一次結果，沒有挑選最高分作為最終值。多輪手機效能介於 96–100，顯示本機排程／量測差異。首輪手機 88、CLS 0.163 的主要問題為前端翻譯後重新排版，已改為預先渲染預設中文。

這些為 localhost 的實驗室數值，不能代替 GitHub Pages 實際網路表現。INP 沒有實際使用者／長時間互動量測，標為 **NOT RUN**，不以 TBT 或 Max Potential FID 代替。Lighthouse 仍列出圖片尺寸、未壓縮 JS、共用 CSS 與快取壽命的改善建議；網站不自行宣稱能控制 GitHub Pages HTTP cache headers。

## 實際修正的問題

1. Search input 消耗第一次 Escape，導致 Command Center 不關閉；改為 dialog 明確處理。
2. Lab 公式造成手機溢出；加入局部水平捲動與鍵盤焦點，不隱藏內容。
3. 裝飾文字與研究符號對比不足；改用較深 semantic token。
4. 舊案例／預覽 CSS 仍引用 V1 色彩變數；改接新主題。
5. 初次載入字典造成中文布局位移；預先輸出中文，保留可逆切換。
6. 語言、搜尋按鈕的可及名稱與可見文字不一致；改為明確且一致的內容結構。
7. 沒有 href 的預覽原始檔連結影響 SEO；提供有效 fallback。
8. 中文 option 文字變化可能更動 value；對篩選選項設定獨立值。
9. 取消發布後舊輸出可能殘留；匯出前驗證 `_site` 路徑並重建。
10. 固定來源助理遮住手機表格；移至頁尾，同時可由 Command Center 開啟。

## 未執行／限制

實體 iOS Safari、Android、Firefox、螢幕閱讀器與完整 WCAG 人工驗收、真實使用者 INP、正式 GitHub Pages 網路測試與遠端 CI 為 NOT RUN。沒有對外部六個作品重跑其研究、臨床、資料庫、多人連線或版本完整測試。沒有把外部專案的 release 聲明算成本次 PASS。

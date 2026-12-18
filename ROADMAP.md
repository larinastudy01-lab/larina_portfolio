# V2 上線剩餘工作 — 2026-12-18

1. 建立獨立 Portfolio Supabase；套用 Migration／Seed、關閉公開註冊、安全授權管理員，驗證真實 Auth／MFA／RLS／Storage。
2. 驗證 Resend 寄件網域、設定伺服器收件者與 Secrets，以管理員確認的地址測試通知與回覆。
3. 設 GitHub 公開連線資訊與可選重建 Token，完成專用測試資料的端到端驗收後部署；確認正式 URL、深連結與排程更新。
4. 補上允許公開的正式 CV PDF、公開聯絡資訊與尚缺的研究 Metadata，保留未確認欄位空白。
5. 實體 Safari／Android／Firefox、輔助科技與正式網路效能量測。

Journal 的 LaTeX／程式高亮、Studio／Supabase／聯絡／CMS 已加入此次程式；外部服務尚未建立，不能視為已上線。詳見 [測試報告](TEST_REPORT.md)。

---

以下為上一版歷史規劃，與 V2 重疊項目以上方狀態為準。

# Portfolio 2.0 Roadmap

截至 2026-12-09，實際交付狀態以 IMPLEMENTATION_REPORT 與 TEST_REPORT 為準。

| 優先序 | 待完成項目 | 相依條件／驗收 |
| --- | --- | --- |
| P0 內容 | 六大專案的完整個人／團隊／AI 分工 | 作者確認後更新 source_note、role 及各案例，不推定未提供內容 |
| P0 內容 | 正式 Academic CV／Engineering PDF、公開 Email、LinkedIn、工作與教學細節 | 提供允許公開版本；目前預覽可列印，正式 PDF 待補 |
| P0 研究 | AI 寫作 A/B/C、樣本設計、模型版本、評分信度與公開成果 | 確認 ELL 與 Mandarin L1 條件；目前只展示已確認的研究方向 |
| P0 稽核 | EF Forest SSG／ART／ARI 代碼與現行案例對照 | 原專案最新程式／任務規格核對後再更新歷史案例全文 |
| P1 研究頁 | 更詳細的研究方法索引與 publications 的多欄分類 | 新增足夠公開研究／論文 metadata 後建立年份、類型、狀態篩選 |
| P1 Garden | 互動知識圖、標籤多選、推薦與字體控制 | 公開筆記數增加後擴充；現有搜尋、wiki links、backlinks 可用 |
| P1 Garden | LaTeX、Mermaid、完整語法高亮 | 選定安全的本地渲染器、依頁 lazy load 並測試 CSP／可及性 |
| P1 Obsidian | 明確選檔的發布 CLI 與附件白名單 | 僅接受 publish=true；乾跑差異、取消發布清理與附件檢查；不讀整個私人 Vault |
| P1 相容性 | 實體 iOS Safari、Android、Firefox、輔助科技與 200% 縮放人工驗收 | Chrome 模擬不代表實機，axe 不等於完整 WCAG 人工審核 |
| P1 效能 | 正式 GitHub Pages 網路效能與真實使用者 INP | 本機 Lighthouse 只是實驗室值；需發布後重新測量 |
| P2 3D | 可選的研究／工程工作室 3D 世界 | 明確使用者動作才載入、退出／暫停／畫質／靜音、WebGL 失敗回退；目前未實作 |
| P2 Ask Larina AI | 真正公開知識 RAG 與生成 | 獨立安全後端、秘密管理、限流、引用驗證、長度限制、注入防護；目前僅本機來源檢索 |
| P2 內容 | 六個作品的代表流程影片與更多實際系統畫面 | 僅已授權公開／示範畫面，避免任何個人、幼兒、醫療與財務資訊 |

其他正式作品的連線、臨床驗證、帳號及資料庫設定不在本 Portfolio 改版範圍。

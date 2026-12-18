"""Append reviewed V2 interface strings to the existing bilingual dictionary."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
PAIRS = [
('Hello, I\'m','你好，我是'),('Human-Centered Researcher · Developer','以人為本的研究者 · 開發者'),('AI & Data Science Learner','AI 與資料科學學習者'),
('RESEARCH · CREATIVITY · LIFE','研究 · 創意 · 生活'),('Research · Creativity · Life','研究 · 創意 · 生活'),('National University of Tainan · Taiwan','國立臺南大學 · 臺灣'),
('More','更多'),('Journal','文章'),('CV','履歷'),('Idea Garden','構想花園'),('Future ideas','未來構想'),('Larina Portfolio V2','Larina 作品集 V2'),('Administrator login','管理員登入'),('More website options','更多網站選項'),
('Privacy','隱私聲明'),('View all','查看全部'),('Recently','近期動態'),('Recent announcements','近期公告'),('Pause updates','暫停動態'),('Play updates','播放動態'),
('Six cognitive tasks, research modules and role-specific interfaces.','六項認知任務、研究模組與依角色設計的操作介面。'),
('IIAI AAI 2026 · Fukui','IIAI AAI 2026 · 福井'),('Everyday planning, health records and finances. A project in development.','整合日常規劃、健康紀錄與財務管理，目前仍在開發中。'),('OneDay','OneDay'),
('Recent Highlights','近期亮點'),('Research Interests','研究方向'),('Featured Projects','精選作品'),('Research Publications','研究發表'),('Latest Journal','最新文章'),('Milestones','重要里程碑'),('Beyond Research','研究以外'),('Contact & Collaboration','聯絡與合作'),
('Outside research, I keep learning through programming and making things.','研究以外，我也透過寫程式與動手創作持續學習。'),('Explore the Interactive Lab','探索互動實驗室'),
('People, data,','人、資料，'),('and a closer look.','與更仔細的觀察。'),('Human and system research cycle','人與系統的研究循環'),('The research cycle connects human questions with systems and feedback.','研究循環將人的問題與系統、回饋連結。'),
('CONTACT & COLLABORATION','聯絡與合作'),('A conversation','一場對話'),('starts here.','從這裡開始。'),('Research, projects, and things we could explore together.','研究、專案，以及值得一起探索的事。'),("Let's connect.",'保持聯繫。'),
('Contact service is not configured yet. Messages cannot be sent.','聯絡服務尚未設定，目前無法寄送訊息。'),('Your message is sent securely to the private inbox.','訊息會安全地送至私人收件匣。'),
('Organization (optional)','所屬單位（選填）'),('Purpose','來信目的'),('Research and academic exchange','研究與學術交流'),('Project collaboration','專案合作'),('Work and internship opportunities','工作與實習機會'),('Technical discussion','技術討論'),('Website feedback','網站回饋'),('Other','其他'),('Website','網站'),
('I agree to the privacy statement and the use of my information to respond to this message.','我同意隱私聲明，並同意使用以上資訊回覆此訊息。'),('Send message','送出訊息'),('Enable JavaScript to send a message.','請啟用 JavaScript 以傳送訊息。'),('Privacy and data retention','隱私與資料保存'),
('LARINA JOURNAL','LARINA JOURNAL'),('Notes along','沿路的'),('the way.','筆記。'),('Research notes, things I build, and what I learn.','研究筆記、動手開發，以及學習中的觀察。'),('Search articles','搜尋文章'),('Search by title or tag','以標題或標籤搜尋'),('Category','分類'),('All categories','所有分類'),('No published articles yet.','目前尚無公開文章。'),('Previous page','上一頁'),('Next page','下一頁'),
('IDEA GARDEN','構想花園'),('Ideas','構想'),('in progress.','持續發想中。'),('Questions and possibilities for future exploration. These are plans, not completed projects.','記錄未來想探索的問題與可能。這些是規劃，並非已完成作品。'),('Search ideas','搜尋構想'),('Stage','進度'),('All stages','所有進度'),('No public ideas yet.','目前尚無公開構想。'),('Future plan','未來規劃'),
('On this page','本頁目錄'),('Article contents','文章目錄'),('Open a shared link','開啟分享連結'),('Use the complete article or idea link to read this page.','請使用完整的文章或構想連結閱讀內容。'),('Article password','文章密碼'),('Unlock article','解鎖文章'),('Copy article link','複製文章連結'),
('PRIVACY','隱私聲明'),('Respect for','尊重'),('your information.','你的資訊。'),('Contact messages','聯絡訊息'),('Contact information is used to read and respond to your message. Only the website administrator can access the inbox. It is not published or sold.','聯絡資訊僅用於閱讀與回覆訊息。只有網站管理員能存取收件匣，資料不會公開或出售。'),
('Retention and requests','保存期限與資料請求'),('Messages are retained for up to 12 months unless needed for an ongoing conversation. To request a copy or deletion, use the contact form and identify the message you sent. The administrator verifies the request before taking action.','來信最長保存 12 個月，持續中的對話則依需要保留。若要取得副本或刪除資料，請透過聯絡表單註明原來信，管理員確認請求後處理。'),
('Website preferences','網站偏好'),('Language, theme and reading preferences are stored on your device. Administrator sessions use the authenticated backend and expire; visitor accounts are not required.','語言、主題與閱讀偏好儲存在你的裝置。管理員登入由後端驗證並有到期時間；訪客無須帳號。'),
('Aggregate analytics','彙總分析'),('Analytics are disabled by default. If enabled, the website counts daily public page views without persistent visitor identifiers, contact details, or full IP addresses. Short-lived hashed request identifiers are used to limit abusive requests.','分析預設關閉。啟用後僅計算每日公開頁面瀏覽量，不保存持續性訪客識別碼、聯絡資訊或完整 IP。短期雜湊請求代碼僅用於限制濫用。'),
('Last curated 2026-12-18 · Dates identify source records or portfolio edits, not inferred project completion.','最後整理於 2026-12-18 · 日期表示來源紀錄或作品集修訂時間，不推定專案完成日期。')]

if __name__ == '__main__':
    PAIRS.extend([
        ('My Toolbox','我的工具箱'),('Projects','作品'),
        ('Choose a resume format, preview the public record and print a copy for your purpose.','選擇履歷格式，預覽公開紀錄，再依用途列印或另存。'),
        ('Medical AI Resume','醫療 AI 履歷'),('General Portfolio','綜合作品履歷'),('Technical Resume','技術履歷')])
    PAIRS.extend([('Larina Journal','Larina Journal'),('Larina Studio','Larina Studio'),('Research notes','研究筆記'),
                  ('Idea','構想'),('Exploration','探索中'),('Planning','規劃中'),('Prototype','原型階段'),
                  ('Development','開發中'),('Released','已推出'),('Paused','暫停中'),('Archived','已封存')])
    for row in json.loads((ROOT/'data/v2_content.json').read_text(encoding='utf-8')):
        for field in ['title','summary']:
            value=row.get(field,{})
            if value.get('en') and value.get('zh'):PAIRS.append((value['en'],value['zh']))
    path=ROOT/'static/i18n/translations.json'
    records=json.loads(path.read_text(encoding='utf-8'))
    by_en={r[0]:i for i,r in enumerate(records)}
    for en,zh in PAIRS:
        if en in by_en:records[by_en[en]]=[en,zh]
        else:records.append([en,zh])
    # Preserve the same mapping for titles supplied by the CMS in either locale.
    path.write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'Updated {len(PAIRS)} V2 interface translations.')

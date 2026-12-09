/* Pure algorithms are exported for boundary tests; DOM demos are page-local. */
(function (scope) {
  'use strict';
  function ucb1(arms) {
    if (!Array.isArray(arms) || !arms.length) throw new RangeError('At least one arm is required.');
    if (arms.some(a => !Number.isInteger(a.count) || a.count < 0 || a.count > 10000 || !Number.isFinite(a.mean) || a.mean < 0 || a.mean > 1)) throw new RangeError('Counts must be integers 0–10000; rewards must be 0–1.');
    const total = arms.reduce((sum, a) => sum + a.count, 0);
    const scores = arms.map(a => ({ ...a, exploration: a.count ? Math.sqrt(2 * Math.log(Math.max(1, total)) / a.count) : null,
      score: a.count ? a.mean + Math.sqrt(2 * Math.log(Math.max(1, total)) / a.count) : null }));
    const unseen = scores.findIndex(a => !a.count);
    const recommended = unseen >= 0 ? unseen : scores.reduce((best, a, i) => a.score > scores[best].score ? i : best, 0);
    return { total, scores, recommended, unseen: unseen >= 0 };
  }
  if (typeof module !== 'undefined') module.exports = { ucb1 };
  scope.LarinaLab = { ucb1 };
  if (typeof document === 'undefined') return;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const en = () => document.documentElement.lang === 'en';
  const label = (a, b) => en() ? a : b;
  const t = text => window.portfolioI18n?.translate(text) || text;
  const tasks = ['SRT', 'PM', 'DCCS', 'CBT', 'ART', 'LB'];
  const counts = $$('[data-count-input]');
  const means = $$('[data-reward-input]');
  const initialCounts = [12,8,3,10,7,5];
  const initialMeans = [.7,.65,.6,.8,.55,.72];
  function updateUcb() {
    const output = $('#ucb-result'); const chart = $('#ucb-chart');
    counts.concat(means).forEach(input => input.removeAttribute('aria-invalid'));
    try {
      counts.concat(means).forEach(input => { if (input.value === '' || !input.checkValidity()) { input.setAttribute('aria-invalid','true'); throw new RangeError('Invalid input'); } });
      const result = ucb1(tasks.map((name,i) => ({ name, count: Number(counts[i].value), mean: Number(means[i].value) })));
      chart.replaceChildren();
      const max = Math.max(1,...result.scores.map(a=>a.score || 0));
      result.scores.forEach(a => { const row = document.createElement('div'); row.className = 'score-row'; const name=document.createElement('span');name.textContent=a.name; const bar=document.createElement('span');bar.className='score-bar';const fill=document.createElement('i');fill.style.setProperty('--score',`${a.score === null ? 100 : a.score / max * 100}%`);bar.append(fill); const score=document.createElement('span');score.textContent=a.score === null ? label('Untried','未嘗試') : a.score.toFixed(3);const explanation=document.createElement('small');explanation.className='score-explanation';explanation.textContent=label(`Mean ${a.mean.toFixed(2)}; exploration ${a.exploration === null ? 'untried' : a.exploration.toFixed(3)}; count ${a.count}`,`平均獎勵 ${a.mean.toFixed(2)}；探索項 ${a.exploration === null ? '未嘗試' : a.exploration.toFixed(3)}；次數 ${a.count}`);row.append(name,bar,score,explanation);chart.append(row); });
      output.classList.remove('lab-error');
      output.textContent=label(`Total selections: ${result.total}. Recommended: ${tasks[result.recommended]}. ${result.unseen ? 'Explore an untried task first; ties follow task order.' : 'Highest mean reward + exploration bonus.'}`,`總選擇次數：${result.total}。推薦：${tasks[result.recommended]}。${result.unseen ? '優先探索未嘗試任務；同分依任務順序。' : '依平均獎勵加探索項的最高分選擇。'}`);
    } catch {
      chart.replaceChildren();output.classList.add('lab-error');output.textContent=label('Enter integer counts from 0 to 10000 and rewards from 0 to 1. Empty or invalid values are not used.','次數請輸入 0 至 10000 的整數，平均獎勵為 0 至 1。空白或不合法資料不會用於推薦。');
    }
  }
  counts.concat(means).forEach(input=>input.addEventListener('input',updateUcb));
  $('#ucb-reset').addEventListener('click',()=>{counts.forEach((c,i)=>c.value=initialCounts[i]);means.forEach((c,i)=>c.value=initialMeans[i]);updateUcb();});

  let ragStep=0;
  const ragExamples = {
    behavior: [
      ['Why keep trial-level records?','為什麼保留逐題紀錄？'],
      ['Identify the concepts: trial, response, error and reaction time.','擷取概念：題次、反應、錯誤、反應時間。'],
      ['Simulation: a query would be converted into a vector representation. No embedding is computed here.','模擬：查詢通常會轉成向量；此處沒有實際計算 embedding。'],
      ['Simulation: compare the query with a small authored example set, not a real vector database.','模擬：比對預先撰寫的示例，不會查詢真實向量資料庫。'],
      ['Example chunk: EF Forest keeps accuracy, reaction time and error types for individual trials.','示例片段：EF Forest 保留逐題正確率、反應時間與錯誤類型。'],
      ['Context: task configuration + trial observations + a public source. No child or medical records are included.','組合脈絡：任務設定、題次觀察與公開來源，不包含幼兒或醫療資料。'],
      ['Simulation boundary: an LLM would receive the context here. No model or API is called.','模擬邊界：正式系統會在這裡提供脈絡給語言模型；此處沒有模型或 API 呼叫。'],
      ['Authored example answer: aggregate accuracy alone cannot distinguish different error patterns or timing.','預先撰寫的示例回答：只有總正確率，無法區分錯誤模式與反應時間。'],
      ['Source: EF Forest public technical record. Inspect the original documentation before making a claim.','來源：EF Forest 公開技術文件。提出結論前應檢查原始說明。']
    ],
    recommendation:[
      ['How is a game recommended?','如何推薦下一個遊戲？'],['Identify the concepts: training game, reward and exploration.','擷取概念：訓練遊戲、獎勵、探索。'],['Simulation: represent the query as an embedding. No model runs here.','模擬：將問題表示為向量；此處不執行模型。'],['Simulation: retrieve an authored recommendation explanation.','模擬：取回預先撰寫的推薦說明。'],['Example chunk: UCB1 selects a training game while task-specific rules handle difficulty.','示例片段：UCB1 選擇訓練遊戲，任務專屬規則負責難度。'],['Context: candidate tasks, feedback history and a separate difficulty layer.','脈絡：候選任務、回饋歷史與分開處理的難度層。'],['No language model is connected. This step illustrates the handoff only.','未連接語言模型，此步驟僅說明資料交接。'],['Authored example: game choice, reward and difficulty are different outputs.','預先撰寫的示例：遊戲選擇、獎勵與難度是不同輸出。'],['Source: EF Forest RACE.md, UCB1 recommendation section.','來源：EF Forest RACE.md 的 UCB1 推薦章節。']
    ]
  };
  function renderRag(){const pair=ragExamples[$('#rag-query').value][ragStep];const output=$('#rag-output');output.replaceChildren();const p=document.createElement('p');p.textContent=label(...pair);output.append(p);if(ragStep===8){const a=document.createElement('a');a.href='https://github.com/larinastudy01-lab/ef-game/blob/main/RACE.md';a.target='_blank';a.rel='noopener noreferrer';a.textContent=t('Current Technical Record');output.append(a);}$$('[data-rag-step]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.ragStep)===ragStep)));$('#rag-prev').disabled=ragStep===0;$('#rag-next').disabled=ragStep===8;}
  $$('[data-rag-step]').forEach(b=>b.addEventListener('click',()=>{ragStep=Number(b.dataset.ragStep);renderRag();}));$('#rag-prev').addEventListener('click',()=>{ragStep=Math.max(0,ragStep-1);renderRag();});$('#rag-next').addEventListener('click',()=>{ragStep=Math.min(8,ragStep+1);renderRag();});$('#rag-reset').addEventListener('click',()=>{ragStep=0;renderRag();});$('#rag-query').addEventListener('change',()=>{ragStep=0;renderRag();});

  const feedbackExamples=[['No Label','無標籤','Explain why a quiet space helps a student focus, then give one concrete example.','說明安靜空間如何幫助專注，再提供一個具體例子。'],['ELL Label','ELL 標籤','Add a specific example and explain the connection between quiet spaces and concentration.','補上一個具體例子，並解釋安靜空間與專注的關聯。'],['Mandarin L1 Label','華語母語標籤','Develop the reason with an example of a student completing a difficult task.','用學生完成困難任務的例子，進一步說明理由。']];
  const feedbackDescriptions={specificity:['Each example points to a passage and asks for a concrete elaboration. No numerical score is assigned.','每個示例都針對段落要求具體延伸；不給予虛構數值分數。'],actionability:['Inspect whether a learner could turn the suggestion into a next editing step.','檢查學習者能否將建議轉換成下一個修改步驟。'],focus:['These authored examples focus on argument development. They do not establish a label effect.','這些預先撰寫的例子關注論點發展，不代表標籤造成影響。']};
  function renderFeedback(){const box=$('#feedback-columns');box.replaceChildren();feedbackExamples.forEach(example=>{const article=document.createElement('article');const h=document.createElement('h3');h.textContent=label(example[0],example[1]);const p=document.createElement('p');p.textContent=label(example[2],example[3]);const dl=document.createElement('dl');const dt=document.createElement('dt');dt.textContent=t($('#feedback-focus').selectedOptions[0].textContent);const dd=document.createElement('dd');dd.textContent=label(...feedbackDescriptions[$('#feedback-focus').value]);dl.append(dt,dd);article.append(h,p,dl);box.append(article);});}$('#feedback-focus').addEventListener('change',renderFeedback);

  let trialTimer=null;let trialState='idle';let signalAt=0;let history=[];
  const target=$('#task-target');
  function clearTrial(){clearTimeout(trialTimer);trialTimer=null;trialState='idle';target.disabled=true;target.classList.remove('ready');target.textContent=t('Wait for the signal');$('#task-start').disabled=false;}
  function renderHistory(){const list=$('#task-history');list.replaceChildren();history.forEach(value=>{const li=document.createElement('li');li.textContent=value;list.append(li);});}
  $('#task-start').addEventListener('click',()=>{clearTrial();trialState='waiting';target.disabled=false;$('#task-start').disabled=true;target.textContent=label('Wait…','等待…');$('#task-status').textContent=label('Wait for the target to change.','請等目標變化後再操作。');trialTimer=setTimeout(()=>{trialState='ready';signalAt=performance.now();target.classList.add('ready');target.textContent=label('Now!','現在！');},900+Math.random()*1800);});
  target.addEventListener('click',()=>{if(trialState==='waiting'){history.unshift(label('Early response · no time recorded','過早反應 · 不記錄反應時間'));$('#task-status').textContent=label('That was before the signal. Try another trial.','訊號尚未出現，請重新開始。');}else if(trialState==='ready'){const time=Math.round(performance.now()-signalAt);history.unshift(`${time} ms · ${label('browser interaction time','瀏覽器互動時間')}`);$('#task-status').textContent=label('Trial complete. This is not a standardized score.','本次完成，這不是標準化分數。');}else return;history=history.slice(0,5);clearTrial();renderHistory();});
  $('#task-reset').addEventListener('click',()=>{clearTrial();history=[];renderHistory();$('#task-status').textContent=t('No trials yet. Nothing is uploaded or stored.');});
  document.addEventListener('visibilitychange',()=>{if(document.hidden && trialState!=='idle'){clearTrial();$('#task-status').textContent=label('Trial cancelled when the page lost visibility.','頁面離開前景，本次已取消。');}});
  window.addEventListener('pagehide',clearTrial);

  const synthetic=tasks.map((name,i)=>({name,trials:12,accuracy:Math.round((8+i%4)/12*1000)/10,reaction:420+i*75}));
  function renderData(){const selected=$('#data-task').value;const metric=$('#data-metric').value;const data=synthetic.filter(a=>selected==='all'||a.name===selected);const chart=$('#data-chart');const table=$('#data-table');chart.replaceChildren();table.replaceChildren();data.forEach(a=>{const row=document.createElement('div');row.className='data-bar';const task=document.createElement('span');task.textContent=a.name;const bar=document.createElement('i');bar.style.setProperty('--bar',`${a[metric]/(metric==='accuracy'?100:1000)*100}%`);const number=document.createElement('span');number.textContent=`${a[metric]}${metric==='accuracy'?'%':' ms'}`;row.title=`${a.name}: ${number.textContent}`;row.append(task,bar,number);chart.append(row);const tr=document.createElement('tr');[a.name,a.trials,number.textContent].forEach(value=>{const td=document.createElement('td');td.textContent=value;tr.append(td);});table.append(tr);});$('#data-title').textContent=label(metric==='accuracy'?'Synthetic accuracy by task':'Synthetic reaction time by task',metric==='accuracy'?'各任務合成正確率':'各任務合成反應時間');}
  $('#data-task').addEventListener('change',renderData);$('#data-metric').addEventListener('change',renderData);
  let hasKey=false;let doorOpen=false;
  $$('[data-puzzle]').forEach(button=>button.addEventListener('click',()=>{const action=button.dataset.puzzle;let result;if(action==='reset'){hasKey=false;doorOpen=false;result=label('The door is closed. No key found.','門關著，尚未找到鑰匙。');}if(action==='observe')result=label(doorOpen?'The door is open.':'There is a small keyhole beside the handle.',doorOpen?'門已打開。':'門把旁有一個小鑰匙孔。');if(action==='key'){hasKey=true;result=label('You found a key under the mat.','你在地墊下找到了鑰匙。');}if(action==='open'){if(hasKey){doorOpen=true;result=label('The key fits. The door opens.','鑰匙吻合，門打開了。');}else result=label('The door is locked. Look for a key first.','門鎖住了，先找鑰匙。');}$('#puzzle-state').textContent=result;}));
  updateUcb();renderRag();renderFeedback();renderData();window.addEventListener('portfolio:language',()=>{updateUcb();renderRag();renderFeedback();renderData();});
})(typeof globalThis !== 'undefined' ? globalThis : this);

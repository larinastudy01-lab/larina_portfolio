
(()=>{"use strict";
const defaults=[
{id:"chen",type:"job",title:"陳震補習班",role:"補習班教師",period:"2023.10 – Present",status:"現職",body:"國小團班、國高中職一對一教學。\n規劃課程、編製教材與設計評量試卷。",tags:"課程設計,班級教學,學習評量",visibility:"public"},
{id:"yang",type:"job",title:"楊瀚補習班",role:"行政人員",period:"2026.03 – Present",status:"現職",body:"負責補習班日常行政事務，協助維持班務運作。",tags:"行政事務,班務協助",visibility:"public"},
{id:"tutor",type:"job",title:"私人家教",role:"Independent Tutor",body:"依學生學習程度、錯題表現和考試目標，安排個人化教學、階段性測驗與學習追蹤。",tags:"個人化學習,學習診斷,進度追蹤",visibility:"public"},
];
const key="larina-experience-v57", by=id=>document.getElementById(id), form=by("expForm"), notice=by("expNotice"), palette=["#eae2f3","#f7e9c9","#ddece4","#e0eaf6"], symbols=["✎","▤","◎","⌘"];
let records=defaults;
const el=(tag,cls,txt)=>{let n=document.createElement(tag);if(cls)n.className=cls;if(txt)n.textContent=txt;return n};
function validUrl(u){try{const a=new URL(u);return a.protocol==="https:"?a.href:""}catch{return ""}}
function save(){try{localStorage.setItem(key,JSON.stringify(records));notice.textContent="已儲存在本機。"}catch{notice.textContent="本機儲存失敗，本次預覽仍已更新。"}render()}
function render(){
 const list=by("expTimeline"), admin=by("expEditorList");list.replaceChildren();
 for(const [i,r] of records.entries()){
  if(r.visibility!=="hidden"){
   const card=el("article","exp-job"), content=el("div"), sym=el("span","exp-symbol",symbols[i%4]);sym.setAttribute("aria-hidden","true");card.style.setProperty("--exp-color",palette[i%4]);card.append(sym,content);
   const title=el("h4","",r.title);if(r.status==="現職")title.append(el("small","","現職"));content.append(title);
   if(r.period)content.append(el("p","exp-period",r.period));if(r.role)content.append(el("p","exp-role",r.role));content.append(el("p","exp-body",r.body||""));
   if(r.tags){const tags=el("div","tags");r.tags.split(/[,，、]/).filter(x=>x.trim()).forEach(x=>tags.append(el("span","",x.trim())));content.append(tags)}
   const url=validUrl(r.url);if(url){const link=el("a","small-action","查看作品 ↗");link.href=url;link.target="_blank";link.rel="noopener noreferrer";content.append(link)}
   list.append(card)
  }

 }
 if(!list.children.length)list.append(el("p","","目前沒有公開工作經驗。"))
}
render();
})();
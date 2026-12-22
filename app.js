/* 英文檢定練習站：主程式 */
{
const E=window.E,LV=window.LV,X=window.X;
const $=i=>document.getElementById(i);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,n)=>shuffle(a).slice(0,n);
/* 帳號：每個帳號的資料存在自己的鍵底下（例如 eng4-srs@帳號ID） */
const RAW={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const DATA_KEYS=["eng4-goal","eng4-pass","eng4-mock","eng4-srs","eng4-days","eng4-st","eng4-mockrun","eng4-wrong"];
const COLORS=["#1d6fd6","#d7263d","#0f8b8d","#d97a00","#7b4fd1","#2e9e5b"];
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let PROF=null,NEWUSER=false;
try{PROF=JSON.parse(RAW.get("eng4-profiles")||"null")}catch(e){}
if(!PROF||!Array.isArray(PROF.list)||!PROF.list.length){
  const id=newId(),had=DATA_KEYS.some(k=>RAW.get(k)!=null);
  PROF={list:[{id,name:"我的帳號",color:COLORS[0],created:Date.now(),last:Date.now()}],cur:id};
  DATA_KEYS.forEach(k=>{const v=RAW.get(k);if(v!=null){RAW.set(`${k}@${id}`,v);RAW.del(k)}});
  NEWUSER=!had;RAW.set("eng4-profiles",JSON.stringify(PROF));
}
if(!PROF.list.some(p=>p.id===PROF.cur))PROF.cur=PROF.list[0].id;
const saveProf=()=>RAW.set("eng4-profiles",JSON.stringify(PROF));
const me=()=>PROF.list.find(p=>p.id===PROF.cur);
const K=(k,id=PROF.cur)=>`${k}@${id}`;
const ls=(k,f)=>{try{const v=RAW.get(K(k));return v?JSON.parse(v):f}catch(e){return f}};
const ss=(k,v)=>{RAW.set(K(k),JSON.stringify(v))};
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(36)};
const fmt=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;
const wcount=t=>(String(t).trim().match(/\S+/g)||[]).length;
const L4="ABCD";
const SAY='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const SECS=[["v","單字"],["p","片語"],["g","文法"],["s","口說"],["l","聽力"],["sp","短題練習"],["lp","長題練習"],["mk","模擬考"],["rv","記憶複習"]];
const GRP=[["learn","學習",["v","p","g"],'<path d="M3 5.5c3-1.3 6-1.2 9 .5v13c-3-1.7-6-1.8-9-.5zM21 5.5c-3-1.3-6-1.2-9 .5v13c3-1.7 6-1.8 9-.5z"/>'],["skill","聽說",["l","s"],'<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>'],["prac","練習",["sp","lp"],'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'],["mk","模考",["mk"],'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>'],["rv","複習",["rv"],'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>']];
const grpOf=s=>GRP.find(g=>g[2].includes(s));
const TYPE={cloze:"段落填空",rc:"閱讀理解",daily:"日常閱讀",academic:"學術文章",conv:"對話",talk:"獨白・講座"};
const LISTEN=t=>t==="conv"||t==="talk";
const IV=[6e5,864e5,2592e5,6048e5,13824e5,3024e6];

let st={exam:"toeic",sec:"v",rate:0.9,hide:false,lv:{},acc:"mix",vmode:"list",mic:true,hideAns:false};
let goals=ls("eng4-goal",{}),pass=ls("eng4-pass",{}),hist=ls("eng4-mock",[]),srs=ls("eng4-srs",{});
const saveSRS=()=>ss("eng4-srs",srs);
let days=ls("eng4-days",{});const dkey=(t=new Date())=>`${t.getFullYear()}-${t.getMonth()+1}-${t.getDate()}`;
function streak(){let n=0;const t=new Date();if(!days[dkey(t)])t.setDate(t.getDate()-1);while(days[dkey(t)]){n++;t.setDate(t.getDate()-1)}return n}
let UID=0;const REG=new Map(),POOL={};
let tm=null,actx=null,MTI=null,SPR=null,RVR=null,SPF={c:"all",n:10},LP={open:null,reveal:false},M=null,MINC=null,CLR=false;

/* 舊版錯題本轉入記憶複習 */
(()=>{const w=ls("eng4-wrong",null);if(!Array.isArray(w))return;w.forEach(x=>{const id=hash(x.exam+"|"+x.q+"|"+x.o[x.a]);if(!srs[id])srs[id]={it:{exam:x.exam,lvn:x.lv||"",k:"m",q:x.q,o:x.o,a:x.a,w:x.w,p:x.p},b:0,due:Date.now(),n:0}});saveSRS();RAW.del(K("eng4-wrong"))})();
/* 長題組編號 */
for(const ex in X.sets)for(const lv in X.sets[ex]){const L=LV[ex].levels.find(l=>l.id===lv);X.sets[ex][lv].forEach((s,i)=>{s.key=`${ex}-${lv}-${i}`;s.lvn=L?L.name:""})}

/* 等級 */
const lvList=()=>LV[st.exam].levels;
const lvId=()=>{const L=lvList(),want=st.lv[st.exam]||goals[st.exam];return L.some(l=>l.id===want)?want:L.find(l=>!l.d).id};
const lvIdx=()=>lvList().findIndex(l=>l.id===lvId());
function cur(){const L=lvList()[lvIdx()],ex=Object.assign({},E[st.exam],L.d||{},{L});ex.v=ex.v.concat((X.vplus[st.exam]||{})[L.id]||[]);return ex}
const passed=l=>{const b=(pass[st.exam]||{})[l.id];return b!=null&&b>=80};
function drawLevels(ex){
  const L=ex.L,list=lvList(),goal=goals[st.exam],best=pass[st.exam]||{};
  $("lvnote").textContent=LV[st.exam].note;
  $("lvrow").innerHTML=list.map(l=>`<button data-lv="${l.id}" aria-pressed="${l.id===L.id}">${goal===l.id?"<em>我的目標</em>":""}<b><i style="background:${l.dot}"></i>${l.name}</b><span>${l.range}・CEFR ${l.cefr}</span>${best[l.id]!=null?`<small>${passed(l)?"✓ 已通過・":""}模擬考最佳 ${best[l.id]}%</small>`:""}</button>`).join("");
  const gi=list.findIndex(l=>l.id===goal);
  const prog=gi<0?"還沒設定目標。選一個想達到的等級，按「設為我的目標」，網站會記住並追蹤進度。":`目標：${list[gi].name}。已通過 ${list.slice(0,gi+1).filter(passed).length} / ${gi+1} 級（該級模擬考答對 8 成以上即算通過）。`+(passed(list[gi])?" 你已達成目標，可以挑戰更高一級！":"");
  $("lvinfo").innerHTML=`<div><h3>${L.name}・${L.range}</h3><details class="lvmore" ${innerWidth>720?"open":""}><summary>這個等級代表什麼、怎麼準備</summary><p><b>這個等級代表：</b>${L.can}</p><p><b>備考重點：</b>${L.tip}</p></details></div><div class="lvside"><button class="btn${goal===L.id?" ghost":""}" data-act="goal">${goal===L.id?"✓ 這是我的目標":"設為我的目標"}</button><div class="ladder" aria-hidden="true">${list.map((l,i)=>`<span class="${passed(l)?"ok":""} ${i===gi?"goal":""}"></span>`).join("")}</div><p>${prog}</p></div>`;
}

/* 語音與口音 */
const ACC={us:["美國","en-US"],uk:["英國","en-GB"],au:["澳洲","en-AU"],ca:["加拿大","en-CA"],nz:["紐西蘭","en-NZ"],ie:["愛爾蘭","en-IE"],in:["印度","en-IN"],za:["南非","en-ZA"],sg:["新加坡","en-SG"]};
const MIX={toeic:["us","uk","ca","au"],ielts:["uk","au","nz","ca","us"],toefl:["us","uk","au","nz"],gept:["us","uk"]};
const FEM=/female|aria|jenny|michelle|ana\b|ava|emma|libby|sonia|maisie|bella|hollie|olivia|natasha|annette|carly|clara|molly|emily|neerja|leah|luna|hazel|susan|zira|samantha|karen|moira|tessa|veena|fiona|catherine|linda|heera|kate|serena|allison|joanna|salli|kimberly|nicole|amy|elsa|imogen|jane|nancy|sara|rosa|yan|luna/i;
const MAL=/\bmale|guy|davis|tony|ryan|thomas|william|liam|mitchell|connor|prabhat|luke|wayne|christopher|eric|brian|andrew|roger|steffan|george|david|mark|daniel|alex|fred|rishi|james|oliver|arthur|ethan|darren|kenneth|duncan|elliot|noah|ken\b|sam\b|jason|tim\b/i;
const synth=window.speechSynthesis;let voices=[];
const lv=()=>{try{voices=synth?synth.getVoices():[]}catch(e){voices=[]}};lv();
if(synth)synth.onvoiceschanged=()=>{lv();fillAcc()};
const voicesFor=c=>{c=c.toLowerCase();const r=v=>/natural|online|neural|premium|enhanced/i.test(v.name)?1:0;return voices.filter(v=>(v.lang||"").replace("_","-").toLowerCase().startsWith(c)).sort((a,b)=>r(b)-r(a))};
function fillAcc(){
  const s=$("acc"),have=voices.length>0;
  s.innerHTML=`<option value="mix">依考試混合</option>`+Object.entries(ACC).map(([k,[n,c]])=>`<option value="${k}">${n}${have&&!voicesFor(c).length?"（此裝置無）":""}</option>`).join("");
  s.value=st.acc;
  const miss=have?MIX[st.exam].filter(k=>!voicesFor(ACC[k][1]).length):[];
  $("accnote").textContent=st.acc==="mix"?`混合模式：${cur().en} 的聽力會隨機使用${MIX[st.exam].map(k=>ACC[k][0]).join("、")}口音。`+(miss.length?`此裝置缺少${miss.map(k=>ACC[k][0]).join("、")}語音，改用 Microsoft Edge 開啟通常能聽到全部口音。`:"")
    :(have&&!voicesFor(ACC[st.acc][1]).length?"此裝置沒有這個口音的語音，會改用其他英語語音；Microsoft Edge 通常提供最多種口音。":`所有聽力都使用${ACC[st.acc][0]}口音。`);
}
let SPK=0;const AUD={on:false,paused:false,src:null,i:0,n:0,lab:"",acc:"",stopCb:null};
function stopAudio(silent){if(!AUD.on)return;SPK++;try{synth.cancel()}catch(e){}const cb=AUD.stopCb;AUD.on=false;AUD.paused=false;AUD.src=null;AUD.stopCb=null;audUI();if(cb&&!silent)cb()}
function pauseAudio(){if(!AUD.on)return;try{if(AUD.paused){synth.resume();AUD.paused=false}else{synth.pause();AUD.paused=true}}catch(e){}audUI()}
function audUI(){
  const b=$("aud");if(!b)return;b.hidden=!AUD.on;
  if(AUD.on){$("audt").textContent=(AUD.paused?"已暫停":"播放中")+(AUD.lab?"：":"")+AUD.lab;$("audm").textContent=`${AUD.acc}口音・第 ${Math.min(AUD.i+1,AUD.n)} / ${AUD.n} 句`;$("audp").textContent=AUD.paused?"▶ 繼續":"❚❚ 暫停";$("audbar").style.width=((AUD.i+1)/AUD.n*100)+"%"}
  document.querySelectorAll("[data-play]").forEach(x=>{const u=+x.dataset.play;if(AUD.on&&u===AUD.src){x.textContent="■ 停止";x.dataset.stop="1";x.disabled=false}else if(x.dataset.stop){delete x.dataset.stop;const r=REG.get(u);if(r&&r.once&&r.it._played){x.textContent="已播放";x.disabled=true}else x.textContent=x.dataset.lbl||"▶ 播放"}});
}
const SPLIT=/(?<!\b(?:Mr|Mrs|Ms|Dr|St|Prof|vs))(?<=[.!?])\s+(?=["“(]?[A-Z0-9])/;
function speak(lines,labId,onend,meta={}){
  if(!synth){flash("此瀏覽器不支援語音朗讀");return}
  stopAudio(true);try{synth.cancel()}catch(e){}
  let key=meta.acc&&ACC[meta.acc]?meta.acc:st.acc;
  if(key==="mix"){const ok=MIX[st.exam].filter(k=>voicesFor(ACC[k][1]).length);key=ok.length?ok[Math.random()*ok.length|0]:MIX[st.exam][0]}
  let pool=voicesFor(ACC[key][1]),note="";
  if(!pool.length){pool=voicesFor("en");note="（此裝置無此口音，已改用其他英語語音）"}
  const fem=pool.find(v=>FEM.test(v.name)&&!/\bmale/i.test(v.name))||pool[0];
  const mal=pool.find(v=>MAL.test(v.name)&&!FEM.test(v.name))||pool.find(v=>v!==fem)||fem;
  const nar=Math.random()<.5?fem:mal,chunks=[];
  lines.forEach(t=>{const m=t.match(/^([WM]):\s*/),body=m?t.slice(m[0].length):t;body.split(SPLIT).forEach(x=>{x=x.trim();if(x)chunks.push([m?m[1]:"",x])})});
  if(!chunks.length)return;
  const tok=++SPK;Object.assign(AUD,{on:true,paused:false,src:meta.src||null,i:0,n:chunks.length,lab:meta.label||"",acc:ACC[key][0]+(note?"（替代）":""),stopCb:meta.onStop||null});
  chunks.forEach(([sp,x],i)=>{const u=new SpeechSynthesisUtterance(x);u.lang=ACC[key][1];u.rate=st.rate;
    const v=sp?(sp==="M"?mal:fem):nar;if(v){u.voice=v;u.lang=v.lang}if(sp==="M"&&mal===fem)u.pitch=.8;
    u.onstart=()=>{if(tok===SPK){AUD.i=i;audUI()}};
    if(i===chunks.length-1){const fin=()=>{if(tok!==SPK)return;AUD.on=false;AUD.src=null;AUD.stopCb=null;audUI();onend&&onend()};u.onend=fin;u.onerror=fin}
    synth.speak(u)});
  audUI();
  if(labId){const el=$(labId);if(el)el.textContent="口音："+ACC[key][0]+note}
}
const short=t=>{t=String(t||"");return t.length>34?t.slice(0,34)+"…":t};
function flash(t){const d=document.createElement("div");d.textContent=t;d.setAttribute("role","status");d.style.cssText="position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#15171c;color:#fff;padding:12px 20px;border-radius:10px;z-index:9;max-width:90vw";document.body.appendChild(d);setTimeout(()=>d.remove(),2600)}
function beep(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g).connect(actx.destination);o.start();o.stop(actx.currentTime+.25)}catch(e){}}

/* 題庫：從資料自動產生短題 */
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
function pool(){
  const key=st.exam+"|"+lvId();if(POOL[key])return POOL[key];
  const ex=cur(),P=[];let lastP=null;
  ex.m.forEach(q=>{let p=q[4];if(p&&!p.startsWith("（"))lastP=p;else if(p)p=lastP;P.push({k:"m",c:"gram",q:q[0],o:q[1],a:q[2],w:q[3],p:p||undefined})});
  ex.g.forEach(g=>P.push({k:"g",c:"gram",q:g.q[0],o:g.q[1],a:g.q[2],w:g.q[3]}));
  const V=ex.v;
  V.forEach(w=>{const others=V.filter(x=>x!==w&&x[2]!==w[2]);
    P.push({k:"vm",c:"vocab",word:w[0],q:`「${w[0]}」的中文意思是？`,o:[w[2],...pick(others,3).map(x=>x[2])],a:0,w:`${w[0]}（${w[1]}）${w[2]}｜${w[3]}`});
    const re=new RegExp("\\b"+reEsc(w[0])+"\\b","i");
    if(re.test(w[3])){const same=others.filter(x=>x[1][0]===w[1][0]&&!re.test(x[0]));P.push({k:"vc",c:"vocab",q:w[3].replace(re,"_____"),o:[w[0],...(same.length>=3?pick(same,3):pick(others,3)).map(x=>x[0])],a:0,w:`${w[0]}：${w[2]}`})}
  });
  ex.p.forEach(p=>{const re=new RegExp("\\b"+reEsc(p[0])+"\\b","i");if(!re.test(p[2]))return;const others=ex.p.filter(x=>x!==p);if(others.length<3)return;P.push({k:"pc",c:"vocab",q:p[2].replace(re,"_____"),o:[p[0],...pick(others,3).map(x=>x[0])],a:0,w:`${p[0]}：${p[1]}`})});
  ex.l.forEach(l=>P.push({k:"ls",c:"listen",q:l.q,o:l.o,a:l.a,t:l.t,w:""}));
  (X.qr[st.exam]||[]).forEach(r=>P.push({k:"qr",c:"listen",q:"選出最適當的回應",o:r.o,a:r.a,t:[r.t],w:"聽到問題後，選能直接回應它的句子。"}));
  P.forEach(it=>it.id=hash(st.exam+"|"+it.q+"|"+it.o[it.a]));
  return POOL[key]=P;
}
const clone=it=>{const c=Object.assign({},it);delete c._picked;delete c._ord;delete c._u;delete c._played;return c};
const ordOf=it=>it._ord||(it._ord=/^(TRUE|YES)$/.test(it.o[0])?it.o.map((_,i)=>i):shuffle(it.o.map((_,i)=>i)));
const passHTML=t=>esc(t).replace(/\[(\d)\]/g,'<b class="blank">( $1 )</b>');

/* 記憶複習：間隔重複 */
function srsRec(it,ok,nosave){
  const id=it.id||(it.id=hash(st.exam+"|"+it.q+"|"+it.o[it.a]));
  let r=srs[id];
  if(!r){r=srs[id]={it:{exam:st.exam,lvn:cur().L.name,k:it.k,q:it.q,o:it.o,a:it.a,w:it.w||"",p:it.p||it.p_,t:it.t||it.t_,pic:it.pic,title:it.title},b:ok?1:0,n:0}}
  else r.b=ok?Math.min(r.b+1,5):0;
  r.n++;r.last=ok;r.due=Date.now()+IV[r.b];days[dkey()]=(days[dkey()]||0)+1;
  if(!nosave){saveSRS();ss("eng4-days",days)}
}
function srsAdd(it){const id=it.id;if(!srs[id]){srs[id]={it:{exam:st.exam,lvn:cur().L.name,k:it.k,q:it.q,o:it.o,a:it.a,w:it.w||""},b:0,n:0,due:Date.now()};saveSRS()}}
const dueList=()=>{const now=Date.now();return Object.entries(srs).filter(([k,r])=>r.it.exam===st.exam&&r.due<=now).sort((a,b)=>a[1].due-b[1].due)};

/* 題目卡（選擇題） */
function itemCard(it,mode,o={}){
  if(!it._u)it._u=++UID;REG.set(it._u,{it,mode,ctx:o.ctx,once:o.once,spoken:o.spoken});
  const ord=ordOf(it),done=mode==="reveal"||(mode==="instant"&&it._picked!=null),sp=o.spoken&&!done;
  let h="";
  if(it.pic)h+=`<div class="pic">${it.pic}</div>`;
  if(it.p)h+=`<div class="passage">${passHTML(it.p)}</div>`;
  if(it.t)h+=`<div class="playrow"><button class="btn sm" data-play="${it._u}" data-lbl="${o.once?"▶ 播放（僅一次）":"▶ 播放"}" ${o.once&&it._played?"disabled":""}>${o.once?(it._played?"已播放":"▶ 播放（僅一次）"):"▶ 播放"}</button><span class="acc" id="acc${it._u}"></span></div>`;
  h+=`<p class="stem">${o.num?`<span class="num">${o.num}</span>`:""}${it.title&&mode==="instant"?"【"+esc(it.title)+"】":""}${esc(it.q)}</p>`;
  h+=`<div class="opts">${ord.map((i,j)=>{let c="";if(done){if(i===it.a)c="right";else if(i===it._picked)c="wrong"}else if(it._picked===i)c="sel";
    return `<button class="opt ${c}" data-it="${it._u}" data-o="${i}" ${done?"disabled":""}><span class="ol">${L4[j]}</span><span>${sp?"（聽音檔）":esc(it.o[i])}</span></button>`}).join("")}</div>`;
  if(done&&o.explain!==false){h+=`<div class="why">${it._picked===it.a?"✓ 答對。":it._picked==null?"未作答。正解："+esc(it.o[it.a])+"。":"✗ 正解："+esc(it.o[it.a])+"。"}${esc(it.w||"")}</div>`;
    if(it.t&&mode!=="reveal"||it.t&&o.showT)h+=`<details><summary>聽力原文</summary><p>${it.t.map(esc).join("<br>")}</p></details>`}
  return h;
}
function setItems(s){return s.qs.map((q,i)=>s.type==="cloze"?{k:"set",q:`第 ${i+1} 格`,o:q[0],a:q[1],w:q[2],p_:s.text,title:s.title,id:hash(st.exam+"|"+s.title+"|"+i)}:{k:"set",q:q[0],o:q[1],a:q[2],w:q[3]||"",p_:s.t?undefined:s.text,t_:s.t,title:s.title,id:hash(st.exam+"|"+s.title+"|"+q[0])})}
function setCard(s,items,o){
  const tgt=o.wrapper||s;if(!tgt._u)tgt._u=++UID;REG.set(tgt._u,{it:tgt,once:o.once});
  let h=`<article class="card"><div class="sethead"><span class="tag">${TYPE[s.type]}</span><h3>${esc(s.title)}</h3></div>`;
  if(s.t)h+=`<div class="playrow"><button class="btn" data-play="${tgt._u}" data-lbl="${o.once?"▶ 播放（僅一次）":"▶ 播放音檔"}" ${o.once&&tgt._played?"disabled":""}>${o.once?(tgt._played?"已播放":"▶ 播放（僅一次）"):"▶ 播放音檔"}</button><span class="acc" id="acc${tgt._u}"></span></div>`;
  else h+=`<div class="passage">${passHTML(s.text)}</div>`;
  h+=items.map((it,i)=>`<div class="q">${itemCard(it,o.reveal?"reveal":"select",{num:(o.num0||1)+i})}</div>`).join("");
  if(s.t&&o.reveal)h+=`<details><summary>聽力原文</summary><p>${s.t.map(esc).join("<br>")}</p></details>`;
  return h+"</article>";
}

/* 計時器（口說） */
function runTimer(id,prep,time,done,onAns){
  stopTimer();let phase=prep?"prep":"ans",left=prep||time,total=left;
  const draw=()=>{const c=$("clk"+id),p=$("ph"+id),t=$("tr"+id);if(!c)return;c.textContent=fmt(left);p.textContent=phase==="prep"?"準備中…":phase==="ans"?"作答中，請開口說！":"時間到 ✓";if(t)t.style.width=(100-left/total*100)+"%"};
  const fin=()=>{if(!tm||tm.id!==id)return;clearInterval(tm.iv);tm=null;phase="end";left=0;draw();beep();done&&done()};
  draw();tm={id,fin,iv:setInterval(()=>{left--;if(left<=0){if(phase==="prep"){phase="ans";left=total=time;beep();onAns&&onAns()}else{fin();return}}draw()},1000)};
  if(phase==="ans"){beep();onAns&&onAns()}
}
function stopTimer(){if(tm){clearInterval(tm.iv);tm=null}}
const timerUI=(id,prep,time)=>`<span class="clock" id="clk${id}">${fmt(prep||time)}</span><span class="phase" id="ph${id}">${prep?`準備 ${prep} 秒・`:""}作答 ${time} 秒</span>`;

/* ======== 語音辨識（麥克風）與口說評分 ======== */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const MOBILE=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent),IS_EDGE=/Edg\//.test(navigator.userAgent);
let DICTN=null,DICTH=false;
try{const u=window.claude&&window.claude.use;if(typeof u==="function")u("dictation").then(d=>{if(d){DICTN=d;if(st.sec==="s"&&!(M&&!M.done))render()}}).catch(()=>{})}catch(e){}
const recAvail=()=>!!(DICTN||SR);
const MICI='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" style="vertical-align:-3px;margin-right:4px"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const REC={on:false,id:null,txt:"",interim:"",err:null,want:false,gate:false,mode:null,r:null,t0:0,upd:null,done:null};
const recLang=()=>["uk","au","ca","nz","ie","in","za","sg"].includes(st.acc)?ACC[st.acc][1]:"en-US";
const recText=()=>(REC.txt+" "+REC.interim).replace(/\s+/g," ").trim();
const recUpd=()=>{if(REC.upd)REC.upd(recText())};
function recStart(id,upd,done,gate){
  const wasD=REC.on&&REC.mode==="d";recStop(true);REC.tok=(REC.tok||0)+1;
  Object.assign(REC,{on:true,id,txt:"",interim:"",err:null,want:true,gate:!!gate,t0:Date.now(),upd,done,ign:wasD?Date.now()+1200:0});
  if(DICTN&&typeof DICTN.start==="function"){REC.mode="d";dictStart()}else if(SR){REC.mode="s";srSession()}else{REC.err="unsupported";recEnd()}
}
function recOpenGate(){if(REC.on&&REC.gate){REC.gate=false;REC.txt="";REC.interim="";REC.t0=Date.now();recUpd()}}
function recStop(silent){
  if(!REC.on)return;
  if(silent){REC.upd=null;REC.done=null}
  REC.want=false;const tk=REC.tok;
  if(REC.mode==="d"){try{DICTN.stop().then(()=>setTimeout(()=>{if(REC.on&&REC.tok===tk)recEnd()},250),()=>{if(REC.tok===tk)recEnd()})}catch(e){recEnd()}}
  else{try{REC.r&&REC.r.stop()}catch(e){}setTimeout(()=>{if(REC.on&&REC.tok===tk&&!REC.want)recEnd()},2500)}
}
function recEnd(){if(!REC.on)return;REC.on=false;REC.want=false;REC.txt=recText();REC.interim="";const cb=REC.done,dur=(Date.now()-REC.t0)/1000;REC.done=null;REC.upd=null;if(cb)cb(REC.txt,REC.err,dur)}
function dictStart(){
  const d=DICTN;
  if(!DICTH){DICTH=true;try{
    d.onPartial(({text})=>{if(REC.on&&REC.mode==="d"&&!REC.gate){REC.interim=text||"";recUpd()}});
    d.onFinal(({text})=>{if(REC.on&&REC.mode==="d"&&!REC.gate){REC.txt=(REC.txt+" "+(text||"")).trim();REC.interim="";recUpd()}});
    d.onState(({state,reason})=>{if(state==="idle"&&REC.on&&REC.mode==="d"&&Date.now()>(REC.ign||0)){if(reason&&!/stopped/.test(reason))REC.err=REC.err||reason;recEnd()}})}catch(e){}}
  try{const p=d.start();if(p&&p.catch)p.catch(e=>{REC.err=(e&&(e.code||e.reason||e.name||e.message))||"not_granted";recEnd()})}catch(e){REC.err="start";recEnd()}
}
function srSession(){
  const tk=REC.tok;let r;try{r=new SR()}catch(e){REC.err="unsupported";recEnd();return}
  REC.r=r;r.lang=recLang();r.interimResults=true;r.maxAlternatives=1;r.continuous=!MOBILE;
  r.onresult=e=>{if(REC.tok!==tk)return;let f="",tmp="";for(let i=0;i<e.results.length;i++){const x=e.results[i],a=x[0];if(x.isFinal&&!(MOBILE&&a.confidence===0))f+=a.transcript+" ";else tmp+=a.transcript+" "}REC.interim=(f+" "+tmp).trim();recUpd()};
  r.onerror=e=>{if(REC.tok!==tk||e.error==="no-speech"||e.error==="aborted")return;REC.err=e.error;REC.want=false};
  r.onend=()=>{if(REC.tok!==tk)return;REC.txt=recText();REC.interim="";if(REC.want&&REC.on&&!REC.err)setTimeout(()=>{if(REC.want&&REC.on)srSession()},MOBILE?150:50);else recEnd()};
  try{r.start()}catch(e){REC.err="start";recEnd()}
}
function errMsg(e){
  e=String(e||"");
  if(/not.allowed|not_granted|service-not-allowed|denied/i.test(e))return "麥克風權限被拒絕，或這個頁面不允許使用麥克風。請點網址列左邊的圖示允許麥克風後再試一次。";
  if(/dismissed/.test(e))return "麥克風權限視窗被關掉了，再按一次開始，並選「允許」。";
  if(/audio-capture/.test(e))return "找不到麥克風：請確認裝置有麥克風，而且沒有被其他程式占用。";
  if(/network/.test(e))return IS_EDGE?"Edge 的語音辨識服務目前連不上（這是 Edge 的已知問題），請改用 Chrome 開啟網站練口說。":"語音辨識需要網路連線，請確認網路後再試一次。";
  if(/language/.test(e))return "這個瀏覽器不支援英文語音辨識，請改用 Chrome。";
  if(/unsupported/.test(e))return "這個瀏覽器不支援語音辨識，請改用電腦或手機的 Chrome。";
  if(/hidden/.test(e))return "切換到其他分頁或 App 時辨識會自動停止，請回到這頁再試一次。";
  return "語音辨識發生錯誤（"+e+"），請再試一次。";
}
/* 文字正規化與比對 */
const ONES="zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "),TENS=",,twenty,thirty,forty,fifty,sixty,seventy,eighty,ninety".split(",");
function n2w(n){if(n<20)return ONES[n];if(n<100)return TENS[n/10|0]+(n%10?" "+ONES[n%10]:"");if(n<1000)return ONES[n/100|0]+" hundred"+(n%100?" "+n2w(n%100):"");
  if(n<10000){const h=n/100|0,r=n%100;if((n>=1100&&n<2000)||n>=2010)return n2w(h)+" "+(r?(r<10?"oh "+ONES[r]:n2w(r)):"hundred");return n2w(n/1000|0)+" thousand"+(n%1000?" "+n2w(n%1000):"")}return String(n)}
function normWords(s){
  s=" "+String(s).toLowerCase().replace(/[’‘]/g,"'")+" ";
  s=s.replace(/\$(\d+)/g,"$1 dollars").replace(/(\d+)\s?%/g,"$1 percent").replace(/\ba\.\s?m\./g,"am").replace(/\bp\.\s?m\./g,"pm").replace(/(\d+):(\d+)/g,(m,a,b)=>a+" "+(+b===0?"":(+b<10?"oh "+(+b):b))).replace(/(\d),(\d{3})/g,"$1$2");
  s=s.replace(/\d+/g,m=>n2w(+m));
  s=s.replace(/\bwon't\b/g,"will not").replace(/\bcan't\b/g,"can not").replace(/\bcannot\b/g,"can not").replace(/\b(it|that|there|what|he|she|who|where|here|let)'s\b/g,(m,a)=>a==="let"?"let us":a+" is").replace(/n't\b/g," not").replace(/'re\b/g," are").replace(/'m\b/g," am").replace(/'ve\b/g," have").replace(/'ll\b/g," will").replace(/'d\b/g," would").replace(/'s\b/g,"");
  return s.replace(/[^a-z' ]+/g," ").replace(/'/g,"").split(/\s+/).filter(Boolean);
}
const stem=w=>w.length>4?w.replace(/(ies|es|s|ed|ing|ly)$/,""):w;
const lev=(a,b)=>{if(Math.abs(a.length-b.length)>1)return 2;let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]};
const weq=(a,b)=>a===b||stem(a)===stem(b)||(a.length>=5&&lev(a,b)<=1);
function align(T,S){
  const n=T.length,m=S.length,dp=[];for(let i=0;i<=n;i++)dp.push(new Uint16Array(m+1));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)dp[i][j]=weq(T[i],S[j])?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
  const res=[],extra=[];let i=0,j=0;
  while(i<n&&j<m){if(weq(T[i],S[j])){res.push(1);i++;j++}else if(dp[i+1][j]>=dp[i][j+1]){res.push(0);i++}else{extra.push(S[j]);j++}}
  while(i<n){res.push(0);i++}while(j<m)extra.push(S[j++]);return {res,extra};
}
const STOP=new Set("a an the and or but so of to in on at for with from by as is are was were be been being am do does did have has had i you he she it we they me my your his her its our their this that these those there here what which who whom whose when where why how not no yes very really just also too than then there they them would could should will can may might must shall about into over after before because while if though although some any many much more most such only other another each every one two first second also well like get got make made take took".split(" "));
const LINKS=["first","firstly","second","secondly","third","finally","because","since","so","however","although","though","for example","for instance","in addition","moreover","also","on the other hand","therefore","as a result","in conclusion","overall","that said","while","such as"];
function scoreSpeech(sp,txt,dur){
  const S=normWords(txt);
  if(sp.target){
    const disp=sp.target.split(/\s+/).filter(Boolean).map(w=>({w,n:normWords(w)})),T=disp.flatMap(x=>x.n),{res,extra}=align(T,S);let k=0;
    disp.forEach(x=>{const r=x.n.map(()=>res[k++]);x.ok=r.length?r.every(Boolean):null;x.part=r.some(Boolean)});
    const ok=res.filter(Boolean).length;
    return {kind:"read",pct:T.length?Math.round(ok/T.length*100):0,ok,n:T.length,disp:disp.map(x=>({w:x.w,ok:x.ok,part:x.part})),missed:[...new Set(disp.filter(x=>x.ok===false).map(x=>x.w.replace(/^[^A-Za-z]+|[^A-Za-z']+$/g,"")).filter(Boolean))],extra};
  }
  const words=S.length,wpm=Math.round(words/(Math.max(dur||0,5)/60)),joined=" "+S.join(" ")+" ",links=LINKS.filter(l=>joined.includes(" "+l+" "));
  let kw=[],used=[];
  if(sp.sample){kw=[...new Set(normWords(sp.sample).filter(w=>w.length>=4&&!STOP.has(w)))];const SS=new Set(S.map(stem));used=kw.filter(w=>SS.has(stem(w)))}
  const tips=[],exp=(sp.time||dur||30)*1.6;
  if(words<exp*.45)tips.push("回答偏短：試著多加一個理由或具體例子，把作答時間用滿。");
  if(wpm<90&&words>=8)tips.push(`語速偏慢（每分鐘約 ${wpm} 字），停頓可能太多；先想好「立場＋兩個理由＋例子」的架構再開口。`);
  if(wpm>175)tips.push("語速偏快，放慢一點讓每個字都清楚。");
  if(links.length<2)tips.push("多用連接詞（first, because, for example, however）讓回答更有條理。");
  if(kw.length&&used.length/kw.length<.25)tips.push("可以參考標準答案的關鍵字與句型。");
  if(!tips.length)tips.push("表現不錯！長度、語速和條理都在合理範圍。");
  return {kind:"open",words,wpm,links,kw,used,tips};
}
const isEn=s=>/^[A-Za-z"“(]/.test(String(s||"").trim());
const spSpec=s=>(/朗讀|複述|複誦/.test(s.k)&&s.read)?{target:s.read}:{sample:isEn(s.ans)?s.ans:null,time:s.time};
const mockSpec=it=>it.k==="rep"?{target:it.t[0]}:(it.read&&/朗讀|複述|複誦/.test(it.tag||""))?{target:it.read}:{sample:isEn(it.ans)?it.ans:null,time:it.time};
const srLive=(txt,gated)=>`<div class="srlive"><b><span class="dot"></span>${gated?"準備時間：嗶聲後開始辨識":"正在聽…說完按「說完了」，或等時間結束"}</b><p class="trans">${esc(txt)||"（請開始說話）"}</p></div>`;
function srHTML(R){
  if(!R)return "";
  if(R.live)return srLive("");
  if(!R.txt)return `<div class="srres"><p style="margin:0">${esc(R.err?errMsg(R.err):"沒有聽到聲音：請確認麥克風沒有靜音，嗶聲後再開口說。")}</p></div>`;
  const x=R.res;let h='<div class="srres">';
  if(x&&x.kind==="read"){
    h+=`<div class="srscore"><b>${x.pct}%</b><span>辨識準確度：原文 ${x.n} 個字中聽出 ${x.ok} 個</span></div><p class="cmp">${x.disp.map(d=>`<span class="${d.ok===false?(d.part?"pt":"no"):"ok"}">${esc(d.w)}</span>`).join(" ")}</p>`;
    h+=x.missed.length?`<p style="margin:6px 0">沒聽出來的字（點一下聽正確唸法）：<br>${x.missed.slice(0,20).map(w=>`<button class="chip" data-say="${esc(w)}">${esc(w)}</button>`).join("")}</p>`:`<p class="meta">每個字都辨識到了，咬字很清楚！</p>`;
    if(x.extra.length)h+=`<p class="meta">多唸或被辨識成別的字：${esc(x.extra.slice(0,15).join(", "))}</p>`;
    h+=`<details><summary>辨識到的原始文字</summary><p class="trans">${esc(R.txt)}</p></details>`;
  }else if(x){
    h+=`<p class="trans">${esc(R.txt)}</p><div class="chips"><span>${x.words} 個字</span><span>語速 ${x.wpm} 字/分</span><span>連接詞 ${x.links.length} 個${x.links.length?"："+esc(x.links.slice(0,5).join(", ")):""}</span>${x.kw.length?`<span>標準答案關鍵字 ${x.used.length}/${x.kw.length}</span>`:""}</div>`;
    if(x.kw.length)h+=`<p class="kw">${x.kw.slice(0,24).map(w=>`<span class="${x.used.includes(w)?"ok":""}">${esc(w)}</span>`).join(" ")}</p>`;
    h+=`<ul class="tips">${x.tips.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`;
  }
  return h+`<p class="meta" style="margin:8px 0 0">${x&&x.kind==="read"?"綠色是聽出來的字；紅色是系統沒聽出來的字，通常是漏唸、唸錯或咬字不清楚的地方。":"語音辨識能判斷別人聽不聽得懂你說的話；發音細節可以點單字，聽標準唸法比較。"}</p></div>`;
}
const SPKR={};const spKey=i=>st.exam+"|"+lvId()+"|"+i;
function spRec(i,gate){
  const s=cur().s[i],k=spKey(i);SPKR[k]={live:true};
  const b=$("sr"+i);if(b)b.innerHTML=srLive("",gate);
  const rb=document.querySelector(`[data-rec="${i}"]`);if(rb){rb.innerHTML="■ 說完了";rb.classList.remove("ghost")}
  recStart("s"+i,txt=>{const x=$("sr"+i);if(x)x.innerHTML=srLive(txt)},(txt,err,dur)=>{
    const R={txt,err,dur,res:txt?scoreSpeech(spSpec(s),txt,dur):null};SPKR[k]=R;
    const x=$("sr"+i);if(x){x.innerHTML=srHTML(R);wrapWords(x)}
    const rb2=document.querySelector(`[data-rec="${i}"]`);if(rb2){rb2.innerHTML=MICI+"再說一次";rb2.classList.add("ghost")}
    if(tm&&tm.id==="s"+i){stopTimer();const tb=document.querySelector(`[data-timer="${i}"]`);if(tb)tb.textContent="再練一次"}
  },gate);
}
function mRec(it,gate){
  const b=$("srm");if(b)b.innerHTML=srLive("",gate);
  recStart("m",txt=>{if(M&&M.spItems&&M.spItems[M.spI]===it){const x=$("srm");if(x)x.innerHTML=srLive(txt)}},(txt,err,dur)=>{
    it.trans=txt;it.err=err||null;it.dur=dur;it.score=txt?scoreSpeech(mockSpec(it),txt,dur):null;
    if(M&&M.spItems&&M.spItems[M.spI]===it){const x=$("srm");if(x)x.innerHTML=srHTML({txt,err,dur,res:it.score})}saveM();
  },gate);
}
const micNote=()=>!recAvail()?"這個瀏覽器不支援語音辨識，請改用電腦或手機的 Chrome 開啟網站。":(DICTN?"使用 Claude 的語音輸入辨識。":"")+(IS_EDGE&&!DICTN?"Edge 的語音辨識有時會失敗，若一直出錯請改用 Chrome。":"")+"第一次使用時瀏覽器會詢問麥克風權限；聲音由瀏覽器"+(DICTN?"與 Claude ":"")+"的語音服務轉成文字，本網站不會儲存錄音。";
function spCard(s,i){
  const R=SPKR[spKey(i)],read=/朗讀|複述|複誦/.test(s.k)&&s.read,rep=/複述|複誦/.test(s.k),ansText=read?s.read:s.ans,tips=read&&!isEn(s.ans)?s.ans:null;
  return `<article class="card spk" style="margin:0"><div class="spkg"><div>
  <span class="tag">${esc(s.k)}</span><p class="prompt">${esc(s.q)}</p>${s.read&&!rep?`<div class="readbox">${esc(s.read)}</div>`:""}
  <div class="timer"><button class="btn" data-timer="${i}">開始計時</button>${rep?`<button class="btn ghost" data-say="${esc(s.read)}">播放句子</button>`:""}${recAvail()?`<button class="btn ghost" data-rec="${i}">${MICI}直接開口說</button>`:""}${timerUI("s"+i,s.prep,s.time)}</div>
  <div class="track"><i id="trs${i}"></i></div><div class="srbox" id="sr${i}">${R?srHTML(R):""}</div></div>
  <aside class="ansbox${st.hideAns?" hid":""}"><div class="ansh"><b>${read?"標準答案（原文）":"標準答案（範例）"}</b>${isEn(ansText)?`<button class="mini" data-say="${esc(ansText)}">聽標準答案</button>`:""}</div>
  <p class="ansp">${esc(ansText)}</p>${tips?`<p class="note anstip">${esc(tips)}</p>`:""}${st.hideAns?'<span class="anscover">點一下顯示標準答案</span>':""}</aside></div></article>`;
}

/* ======== 點單字查詢 ======== */
let DICT=null,DICTP=null,DKEYS=null,LKW=null;
const loadDict=()=>DICTP||(DICTP=fetch("dict.json").then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).then(j=>{DICT=j;DKEYS=Object.keys(j.d);return j}).catch(e=>{DICTP=null;throw e}));
function findWord(raw){
  const D=DICT.d,I=DICT.i,w=raw.toLowerCase().replace(/[’']s$/,"").replace(/[’]/g,"'");
  const t=x=>D[x]?x:(I[x]&&D[I[x]]?I[x]:null);let r=t(w);if(r)return r;
  for(const c of [w.replace(/ies$/,"y"),w.replace(/es$/,""),w.replace(/s$/,""),w.replace(/ied$/,"y"),w.replace(/ed$/,""),w.replace(/ed$/,"e"),w.replace(/ing$/,""),w.replace(/ing$/,"e"),w.replace(/([b-df-hj-np-tv-z])\1(ed|ing)$/,"$1"),w.replace(/er$/,""),w.replace(/est$/,""),w.replace(/ly$/,""),w.replace(/ily$/,"y")])if(c!==w&&c.length>1&&(r=t(c)))return r;
  return null;
}
function lookup(raw){const lw=raw.toLowerCase().replace(/\s+/g," ");if(DICT.d[lw])return {w:lw,e:DICT.d[lw]};if(lw.includes(" ")){for(const v of [lw.replace(/^(be|to|get|make|take) /,""),lw.replace(/ one's /," one's ").replace(/^(.*?) (?:in|on|of|for|to|with)$/,"$1")])if(v!==lw&&DICT.d[v])return {w:v,e:DICT.d[v],from:raw}}const h=raw.includes(" ")?null:findWord(raw);return h?{w:h,e:DICT.d[h],from:raw}:null}
const shortMean=t=>String(t||"").split("\n")[0].replace(/^[a-z]+\.\s*/,"").split(/[,，;；]/).slice(0,2).join("、").trim().slice(0,18);
const vmQ=w=>`「${w}」的中文意思是？`;
const inSrsWord=w=>Object.values(srs).some(r=>r.it.exam===st.exam&&r.it.q===vmQ(w));
function addWordSRS(w){
  let it=pool().find(i=>i.k==="vm"&&i.word.toLowerCase()===w);
  if(!it&&DICT&&DICT.d[w]){const mean=shortMean(DICT.d[w][1]);if(!mean)return false;const ds=[];let g=0;
    while(ds.length<3&&g++<300){const k=DKEYS[Math.random()*DKEYS.length|0],m=shortMean(DICT.d[k][1]);if(k!==w&&m&&m!==mean&&!ds.includes(m))ds.push(m)}
    it={k:"vm",c:"vocab",word:w,q:vmQ(w),o:[mean,...ds],a:0,w:`${w} /${DICT.d[w][0]}/ ${DICT.d[w][1].split("\n")[0]}`};it.id=hash(st.exam+"|"+it.q+"|"+mean)}
  if(!it)return false;srsAdd(it);return true;
}
function lkHTML(raw,r,state){
  const w=r?r.w:raw.toLowerCase(),e=r&&r.e,bank=cur().v.find(v=>v[0].toLowerCase()===w);
  const accs=[["us","美式"],["uk","英式"]].concat(st.acc!=="mix"&&st.acc!=="us"&&st.acc!=="uk"?[[st.acc,ACC[st.acc][0]]]:[]);
  return `<button class="mini lkx" data-lkx aria-label="關閉">關閉</button><div class="lkh"><b>${esc(w)}</b>${e&&e[0]?`<span class="ipa">/${esc(e[0])}/</span>`:""}</div>
  ${r&&r.from&&r.from.toLowerCase()!==w?`<p class="meta" style="margin:2px 0 0">「${esc(r.from)}」是 ${esc(w)} 的變化形</p>`:""}
  <div class="lkb">${accs.map(([k,n])=>`<button class="btn sm ghost" data-lsay="${k}">${SAY}${n}發音</button>`).join("")}</div>
  ${state==="loading"?'<p class="meta">查詢中…（第一次查詢會下載字典，約 1 MB）</p>':state==="offline"?'<p class="meta">字典載入失敗，請確認網路連線；仍可聽發音，或到劍橋詞典查詢。</p>':e?`<p class="lkt">${esc(e[1])}</p>${e[2]?`<p class="lktag">${e[2].split(" ").map(t=>`<span>${esc(t)}</span>`).join("")}</p>`:""}`:'<p class="meta">內建字典沒有這個字，可以到劍橋詞典查詢。</p>'}
  ${bank?`<p class="lkbank"><b>本等級單字</b>：${esc(bank[2])}<br><span class="meta">${esc(bank[3])}</span></p>`:""}
  <div class="lkb">${state?"":e||bank?`<button class="mini" data-lkadd ${inSrsWord(w)?"disabled":""}>${inSrsWord(w)?"✓ 已在複習中":"＋ 加入複習"}</button>`:""}<a class="mini" href="https://dictionary.cambridge.org/dictionary/english-chinese-traditional/${encodeURIComponent(w.replace(/ /g,"-"))}" target="_blank" rel="noopener">劍橋詞典</a></div>`;
}
function placeLk(anchor){
  const box=$("lk");if(innerWidth<=720||!anchor||!anchor.getBoundingClientRect){box.style.left="";box.style.top="";return}
  const r=anchor.getBoundingClientRect(),bw=box.offsetWidth,bh=box.offsetHeight;
  let left=Math.min(Math.max(10,r.left),innerWidth-bw-10),top=r.bottom+8;if(top+bh>innerHeight-10)top=Math.max(10,r.top-bh-8);
  box.style.left=left+"px";box.style.top=top+"px";
}
function openLook(raw,anchor){
  raw=String(raw).trim().replace(/^[^A-Za-z]+|[^A-Za-z]+$/g,"");if(!raw||raw.length>40)return;
  document.querySelectorAll(".w.on").forEach(x=>x.classList.remove("on"));if(anchor&&anchor.classList)anchor.classList.add("on");
  const box=$("lk");LKW={raw,anchor};box.hidden=false;
  const draw=(r,s)=>{if(LKW&&LKW.raw===raw){LKW.w=r?r.w:raw.toLowerCase();box.innerHTML=lkHTML(raw,r,s);placeLk(anchor)}};
  if(DICT)draw(lookup(raw));else{draw(null,"loading");loadDict().then(()=>draw(lookup(raw))).catch(()=>draw(null,"offline"))}
}
function closeLook(){const b=$("lk");if(b)b.hidden=true;LKW=null;document.querySelectorAll(".w.on").forEach(x=>x.classList.remove("on"))}
const WSEL=".passage,.readbox,.eg,.prompt,.stem,.why,.ansp,.trans,.cmp,.kw,.post,.wrongl,details p,.word h3";
const WRE=/[A-Za-z]+(?:['’-][A-Za-z]+)*/g;
function wrapWords(root){
  if(!root||(M&&!M.done))return;
  const els=root.matches&&root.matches(WSEL)?[root]:[];root.querySelectorAll(WSEL).forEach(x=>els.push(x));
  els.forEach(el=>{
    if(el.dataset.ww||el.closest("button,a,label,textarea,select,.opt,.fc,.tiles,.bans,.lk"))return;el.dataset.ww="1";
    const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:n=>/[A-Za-z]/.test(n.nodeValue)&&!n.parentElement.closest("button,a,.w,textarea")?1:3}),nodes=[];
    while(tw.nextNode())nodes.push(tw.currentNode);
    nodes.forEach(n=>{const t=n.nodeValue,fr=document.createDocumentFragment();let last=0;WRE.lastIndex=0;let m;
      while((m=WRE.exec(t))){if(m.index>last)fr.appendChild(document.createTextNode(t.slice(last,m.index)));const sp=document.createElement("span");sp.className="w";sp.textContent=m[0];fr.appendChild(sp);last=m.index+m[0].length}
      if(last<t.length)fr.appendChild(document.createTextNode(t.slice(last)));n.parentNode.replaceChild(fr,n)});
  });
}
$("lk").addEventListener("click",e=>{const b=e.target.closest("[data-lkx],[data-lsay],[data-lkadd]");if(!b)return;e.stopPropagation();
  if(b.dataset.lkx!=null)closeLook();
  else if(b.dataset.lsay){const w=LKW&&LKW.w;if(w)speak([w],null,null,{acc:b.dataset.lsay,label:w})}
  else if(b.dataset.lkadd!=null){const w=LKW&&LKW.w;if(w&&addWordSRS(w)){b.disabled=true;b.textContent="✓ 已在複習中";flash("已加入記憶複習")}else flash("這個字無法自動出題，可以先記在單字卡")}},true);
let SELT=null;
document.addEventListener("selectionchange",()=>{clearTimeout(SELT);SELT=setTimeout(()=>{
  if(M&&!M.done)return;const s=getSelection();if(!s||s.isCollapsed||!s.rangeCount)return;const t=s.toString().trim();
  if(!/^[A-Za-z][A-Za-z'’ -]{0,38}$/.test(t)||t.split(/\s+/).length>4)return;
  const n=s.anchorNode&&(s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement);if(!n||!n.closest("main")||n.closest("input,textarea,button,.lk"))return;
  if(LKW&&LKW.raw.toLowerCase()===t.toLowerCase())return;const rect=s.getRangeAt(0).getBoundingClientRect();openLook(t,{getBoundingClientRect:()=>rect})},550)});
addEventListener("scroll",()=>{if(LKW&&innerWidth>720)closeLook()},{passive:true});

/* ======== 畫面 ======== */
const H=(ex,t)=>`<h2>${t} <small class="lvtag">${ex.name}・${ex.L.name}</small></h2>`;
function render(){
  if(REC.on&&!(M&&!M.done))recStop(true);
  {const p=me();if(p&&Date.now()-(p.last||0)>6e4){p.last=Date.now();saveProf()}drawMe()}
  const ex=cur();
  document.documentElement.style.setProperty("--ex",ex.color);
  document.body.classList.toggle("examing",!!(M&&!M.done));
  $("exams").innerHTML=Object.entries(E).map(([k,x])=>`<button data-exam="${k}" aria-pressed="${k===st.exam}"><b>${x.name}</b><span>${x.en}</span></button>`).join("");
  const due=dueList().length;
  $("tabs").innerHTML=SECS.map(([k,n])=>`<button data-sec="${k}" aria-pressed="${k===st.sec}">${n}${k==="rv"&&due?`<span class="badge">${due}</span>`:""}</button>`).join("");
  $("about").innerHTML=ex.about;
  stopAudio(true);fillAcc();drawLevels(ex);stopTimer();REG.clear();
  const td=days[dkey()]||0,sk=streak();$("today").innerHTML=`今天已練 <b>${td}</b> 題${sk?`・連續 <b>${sk}</b> 天`:""}`;
  const g=grpOf(st.sec);
  $("bnav").innerHTML=GRP.map(([k,n,ss,ic])=>`<button data-grp="${k}" aria-pressed="${g&&g[0]===k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic}</svg>${n}${k==="rv"&&due?`<span class="badge">${due}</span>`:""}</button>`).join("");
  const sub=g&&g[2].length>1&&!(M&&!M.done)?`<div class="seg subseg">${g[2].map(k=>`<button data-sec="${k}" aria-pressed="${k===st.sec}">${SECS.find(x=>x[0]===k)[1]}</button>`).join("")}</div>`:"";
  $("main").innerHTML=sub+({v:vocab,p:phrases,g:grammar,s:speaking,l:listening,sp:shortP,lp:longP,mk:mock,rv:review})[st.sec](ex);
  if(LKW)closeLook();wrapWords($("main"));
  if(location.hash.slice(1)!==st.sec){try{history.replaceState(null,"","#"+st.sec)}catch(e){}}
  const at=document.querySelector('.tabs [aria-pressed="true"]');if(at&&at.scrollIntoView)try{at.scrollIntoView({block:"nearest",inline:"center"})}catch(e){}
}
const sayBtn=t=>`<button class="say" data-say="${esc(t)}" aria-label="播放發音">${SAY}</button>`;

function vocab(ex){
  const P=pool();
  return H(ex,"核心單字")+`<p class="lead">本等級 ${ex.v.length} 個單字。點喇叭聽發音；按「加入複習」排進記憶複習；也可以直接用這些字出題練習。</p>
  <div class="seg" style="margin-bottom:14px"><button data-vmode="list" aria-pressed="${st.vmode!=="card"}">清單</button><button data-vmode="card" aria-pressed="${st.vmode==="card"}">單字卡（左右滑動）</button></div>
  ${st.vmode==="card"?`<div class="fcwrap" id="fcw">${shuffleV(ex.v).map(([w,p,z,e])=>`<div class="fc" role="button" tabindex="0" data-fc="1"><h3>${esc(w)}</h3><span class="pos">${p}</span><p class="hint">點一下看中文</p><div class="back"><p class="zh" style="font-size:20px">${z}</p><p class="eg">${esc(e)}</p></div><div class="tools" style="margin:10px 0 0;justify-content:center">${sayBtn(w+". "+e)}<button class="mini" data-addv="${esc(w)}">＋ 還不熟，加入複習</button></div></div>`).join("")}</div><div class="fcnav"><button class="btn ghost sm" data-fcgo="-1" aria-label="上一張">←</button><span id="fcn">1 / ${ex.v.length}</span><button class="btn ghost sm" data-fcgo="1" aria-label="下一張">→</button></div>`:""}
  <div class="tools"${st.vmode==="card"?' hidden':''}><input class="search" id="vq" placeholder="搜尋單字或中文…" aria-label="搜尋單字"><button class="btn ghost" data-act="hide">${st.hide?"顯示中文":"遮住中文"}</button><button class="btn" data-act="vpractice">用這些單字出題</button></div>
  <div class="grid ${st.hide?"hide":""}" id="vgrid"${st.vmode==="card"?" hidden":""}>${ex.v.map(([w,p,z,e])=>{const it=P.find(i=>i.k==="vm"&&i.word===w);const inn=it&&srs[it.id];
    return `<article class="card" data-k="${esc((w+z).toLowerCase())}"><div class="word"><h3>${esc(w)}</h3><span class="pos">${p}</span>${sayBtn(w+". "+e)}</div><p class="zh">${z}</p><p class="eg">${esc(e)}</p><p style="margin:10px 0 0"><button class="mini" data-addv="${esc(w)}" ${inn?"disabled":""}>${inn?"✓ 已在複習中":"＋ 加入複習"}</button></p></article>`}).join("")}</div>`;
}
var VORD=null;const shuffleV=v=>{const k=st.exam+lvId();if(!VORD||VORD.k!==k||VORD.v.length!==v.length)VORD={k,v:shuffle(v)};return VORD.v};
function phrases(ex){
  return H(ex,"常考片語")+`<p class="lead">片語常出現在填空與聽力題，記住整句例句最有效。</p><div class="list">${ex.p.map(([w,z,e])=>`<div class="row"><b data-lkp="${esc(w)}" class="lkp">${esc(w)}</b><div><strong>${z}</strong><br><span class="eg">${esc(e)}</span></div>${sayBtn(e)}</div>`).join("")}</div>`;
}
function grammar(ex){
  const G=pool().filter(i=>i.k==="g");
  return H(ex,"文法重點")+`<p class="lead">每個重點附一題小測驗，作答後立刻看解析，答過的題目會排進記憶複習。</p><div class="tools"><button class="mini" data-act="regrade">清除作答重新練</button></div>
  <div class="grid">${ex.g.map((g,i)=>`<article class="card gpoint"><h3>${g.t}</h3><p style="margin:0">${g.d}</p><p class="eg">${g.ex}</p><div class="q">${itemCard(G[i],"instant")}</div></article>`).join("")}</div>`;
}
function speaking(ex){
  return H(ex,"口說練習")+`<p class="lead">按「開始計時」進入準備時間，嗶聲後開口回答。開啟語音辨識後，系統會把你說的話轉成文字，並和標準答案比對；點任何英文單字可以查意思和唸法。</p>
  <div class="card micbar"><div><b>${MICI}麥克風語音辨識：${recAvail()?(st.mic?"開啟":"關閉"):"無法使用"}</b><p class="meta" style="margin:4px 0 0">${esc(micNote())}</p></div><div class="tools" style="margin:0">${recAvail()?`<button class="btn ${st.mic?"ghost":""}" data-act="mictog">${st.mic?"關閉辨識":"開啟辨識"}</button>`:""}<button class="btn ghost" data-act="anstog">${st.hideAns?"顯示標準答案":"遮住標準答案"}</button></div></div>
  <div class="list">${ex.s.map((s,i)=>spCard(s,i)).join("")}</div>`;
}
function listening(ex){
  const Ls=pool().filter(i=>i.k==="ls");
  return H(ex,"聽力練習")+`<p class="lead">先別看文字，按播放後作答。口音可在上方切換；想練一段多題的長篇聽力，請到「長題練習」。</p><div class="tools"><button class="mini" data-act="regrade">清除作答重新練</button></div>
  <div class="list">${Ls.map(it=>`<article class="card" style="margin:0">${itemCard(it,"instant")}</article>`).join("")}</div>`;
}

/* 短題練習 */
function runner(R,name,ex){
  const n=R.list.length;
  if(R.i>=n)return H(ex,name)+`<div class="score"><b>${R.ok} / ${n}</b><div>答對率 ${Math.round(R.ok/n*100)}%。答錯的題目 10 分鐘後會出現在「記憶複習」，答對的題目會在 1 天後再抽考，之後間隔越拉越長。</div><button class="btn light" data-act="${R.src}again">再來一組</button><button class="btn light" data-act="${R.src}quit">回到設定</button></div>`;
  const it=R.list[R.i];
  return H(ex,name)+`<div class="runhead"><span>第 ${R.i+1} / ${n} 題</span><span>答對 ${R.ok}</span><span class="kbd">快捷鍵：1–4 選答案・Enter 下一題・P 播放・Esc 停止語音</span><button class="mini" data-act="${R.src}quit">結束</button></div><div class="track"><i style="width:${R.i/n*100}%"></i></div>
  <article class="card">${R.src==="rv"?`<span class="tag">${esc(it.lvn||"")}${it.title?"・"+esc(it.title):""}</span>`:""}${itemCard(it,"instant",{ctx:R})}</article>${it._picked!=null?`<div class="actbar"><button class="btn" data-act="next">${R.i+1<n?"下一題 →":"看結果"}</button></div>`:""}`;
}
function shortP(ex){
  if(SPR)return runner(SPR,"短題練習",ex);
  const P=pool(),cats=[["all","全部"],["vocab","單字・片語"],["gram","文法・綜合"],["listen","短聽力"]],cnt=c=>c==="all"?P.length:P.filter(i=>i.c===c).length;
  return H(ex,"短題練習")+`<p class="lead">一題一題快速作答、立刻看解析。單字與片語題會從本等級字庫自動出題，每次選項都不一樣；答過的題目會自動排進「記憶複習」。</p>
  <div class="card"><h3 class="h3">題型（本等級共 ${P.length} 題）</h3><div class="seg">${cats.map(([k,n])=>`<button data-spc="${k}" aria-pressed="${SPF.c===k}">${n}（${cnt(k)}）</button>`).join("")}</div>
  <h3 class="h3">題數</h3><div class="seg">${[10,20,30].map(n=>`<button data-spn="${n}" aria-pressed="${SPF.n===n}">${n} 題</button>`).join("")}</div>
  <div class="tools" style="margin:18px 0 0"><button class="btn" data-act="spstart">開始練習</button></div></div>`;
}

/* 長題練習 */
const setsOf=id=>(X.sets[st.exam]||{})[id]||[];
const findSet=k=>{for(const l of lvList())for(const s of setsOf(l.id))if(s.key===k)return s};
const estMin=s=>Math.max(2,Math.round(s.qs.length*(LISTEN(s.type)?.8:1.4)+(s.text?s.text.split(" ").length/180:0)));
function longP(ex){
  if(LP.open){const s=findSet(LP.open);if(s){s._p=s._p||setItems(s);const ok=s._p.filter(i=>i._picked===i.a).length;
    return H(ex,"長題練習")+`<div class="tools"><button class="mini" data-act="lpback">← 回到題組列表</button></div>${LP.reveal?`<div class="score"><b>${ok} / ${s._p.length}</b><div>${s.lvn}・${TYPE[s.type]}。題目已排進記憶複習。</div><button class="btn light" data-act="lpredo">重做這組</button></div>`:""}
    ${setCard(s,s._p,{reveal:LP.reveal})}${LP.reveal?"":`<div class="tools"><button class="btn" data-act="lpcheck">核對答案</button><span class="lead" style="margin:0">練習模式可重複播放；模擬考中每段只能播一次。</span></div>`}`}LP.open=null}
  const idx=lvIdx(),list=lvList(),mine=setsOf(list[idx].id),oth=list.filter((_,i)=>i!==idx).flatMap(l=>setsOf(l.id));
  const card=s=>`<article class="card"><span class="tag" style="align-self:flex-start;margin:0">${LISTEN(s.type)?"聽力":"閱讀"}・${TYPE[s.type]}</span><h3>${esc(s.title)}</h3><span class="meta">${s.lvn}・${s.qs.length} 題・約 ${estMin(s)} 分鐘</span><button class="btn sm" data-lpo="${s.key}">開始</button></article>`;
  return H(ex,"長題練習")+`<p class="lead">一篇文章或一段音檔搭配多題，對應正式考試的段落填空、閱讀理解、對話與講座題。和「短題練習」分開，方便專心練長篇的理解與速度。</p>
  <h3 class="h3">本等級（${list[idx].name}）</h3><div class="setlist">${mine.map(card).join("")||'<p class="empty">本等級沒有題組</p>'}</div>
  <details><summary>其他等級的題組（${oth.length}）</summary><div class="setlist" style="margin-top:12px">${oth.map(card).join("")}</div></details>`;
}

/* 記憶複習 */
const sod=d=>{const t=new Date();t.setHours(0,0,0,0);t.setDate(t.getDate()+d);return t.getTime()};
function review(ex){
  if(RVR)return runner(RVR,"記憶複習",ex);
  const now=Date.now(),rs=Object.values(srs).filter(r=>r.it.exam===st.exam),due=rs.filter(r=>r.due<=now),soon=rs.filter(r=>r.due>now&&r.due<=now+864e5);
  const days=[...Array(7)].map((_,d)=>rs.filter(r=>r.due<sod(d+1)&&(d===0||r.due>=sod(d))).length),mx=Math.max(1,...days),wk="日一二三四五六";
  return `<h2>記憶複習 <small class="lvtag">${ex.name}・全部等級</small></h2><p class="lead">間隔重複：答錯的題目 10 分鐘後再考；答對後依序間隔 1、3、7、16、35 天再抽考，越熟的題目越晚出現，快忘記時剛好再複習一次。</p>
  <div class="stats"><div><b>${due.length}</b><span>現在該複習</span></div><div><b>${rs.filter(r=>r.b<=1).length}</b><span>學習中</span></div><div><b>${rs.filter(r=>r.b>=2&&r.b<=3).length}</b><span>漸漸熟悉</span></div><div><b>${rs.filter(r=>r.b>=4).length}</b><span>已熟記</span></div></div>
  <div class="tools">${due.length?`<button class="btn" data-act="rvstart">開始複習（${Math.min(due.length,20)} 題）</button>`:`<span class="lead" style="margin:0">${rs.length?"目前沒有到期的題目，晚點再回來。":"記憶庫還是空的。去單字、短題、長題或模擬考練幾題，系統就會開始排複習。"}</span>`}${soon.length?`<button class="btn ghost" data-act="rvearly">提早複習 24 小時內的 ${Math.min(soon.length,20)} 題</button>`:""}</div>
  <div class="card"><h3 class="h3">未來 7 天的複習量</h3><div class="week">${days.map((n,d)=>`<div><b>${n}</b><i style="height:${n/mx*100}%"></i><span>${d?"週"+wk[new Date(sod(d)).getDay()]:"今天"}</span></div>`).join("")}</div></div>
  ${rs.length?`<p class="note">本科共 ${rs.length} 題在記憶庫中。<button class="mini" data-act="rvclear">${CLR?"確定清除？再按一次":"清除本科記憶"}</button></p>`:""}`;
}

/* ======== 仿真模擬考 ======== */
const MOCK={
toeic:{name:"TOEIC 聽力與閱讀",off:[["聽力","Part 1 照片描述 6・Part 2 應答問題 25・Part 3 簡短對話 39・Part 4 簡短獨白 30","100 題・約 45 分鐘"],["閱讀","Part 5 句子填空 30・Part 6 段落填空 16・Part 7 閱讀理解 54","100 題・75 分鐘"]],
 secs:[{n:"聽力",k:"L",pace:27,parts:[["Part 1 照片描述","pic",3,{spoken:1,dir:"看照片（此處以文字描述代替），聽四個敘述，選出最符合的一個。選項只唸不印。"}],["Part 2 應答問題","qr",8,{spoken:1,dir:"聽一個問題或敘述與三個回應，選出最適當的回應。選項只唸不印。"}],["Part 3 簡短對話","conv",2,{dir:"聽一段對話後回答三題。"}],["Part 4 簡短獨白","talk",2,{dir:"聽一段獨白後回答三題。"}]]},
  {n:"閱讀",k:"R",pace:45,parts:[["Part 5 句子填空","short",12,{dir:"選出最適合填入句子的答案。"}],["Part 6 段落填空","cloze",1,{dir:"閱讀文章，選出最適合填入空格的答案。"}],["Part 7 閱讀理解","rc",2,{dir:"閱讀單篇或多篇文章後回答問題。"}]]}]},
ielts:{name:"IELTS Academic",off:[["Listening","Part 1–4，共 40 題","約 30 分鐘"],["Reading","3 篇學術長文，共 40 題","60 分鐘"],["Writing","Task 1 圖表描述（至少 150 字）・Task 2 議論文（至少 250 字）","60 分鐘"],["Speaking","Part 1 簡答・Part 2 個人陳述・Part 3 深入討論","11–14 分鐘"]],
 secs:[{n:"Listening",k:"L",pace:45,parts:[["Part 1 日常對話","conv",1,{}],["Part 2 日常獨白","talk",1,{}],["Part 3 學術討論","conv",1,{}],["Part 4 學術講座","talk",1,{}]]},
  {n:"Reading",k:"R",pace:90,parts:[["Passage 1","rc",1,{}],["Passage 2","rc",1,{}],["Passage 3","rc",1,{}]]},
  {n:"Writing",k:"W",time:3600,parts:[["Task 1（建議 20 分鐘）","w:t1",1,{min:150}],["Task 2（建議 40 分鐘）","w:t2",1,{min:250}]]},
  {n:"Speaking",k:"S",parts:[["Part 1–3","speak",0,{}]]}]},
toefl:{name:"TOEFL iBT（2026 新制）",off:[["Reading","Complete the Words・Read in Daily Life・Read an Academic Passage","35–48 題・約 18–27 分鐘"],["Listening","Choose a Response・Conversation・Announcement・Academic Talk","35–45 題・約 18–27 分鐘"],["Writing","Build a Sentence・Write an Email・Academic Discussion","12 題・約 23 分鐘"],["Speaking","Listen and Repeat・Take an Interview","11 題・約 8 分鐘"]],
 secs:[{n:"Reading",k:"R",pace:33,parts:[["Complete the Words","ctw",1,{dir:"補完段落中缺少字母的單字。"}],["Read in Daily Life","daily",1,{}],["Read an Academic Passage","academic",1,{}]]},
  {n:"Listening",k:"L",pace:33,parts:[["Listen and Choose a Response","qr",6,{dir:"聽一句話，選出最適當的回應。"}],["Listen to a Conversation","conv",1,{}],["Listen to an Academic Talk","talk",1,{}]]},
  {n:"Writing",k:"W",time:1260,parts:[["Build a Sentence","build",5,{dir:"把詞語排成正確的句子。"}],["Write an Email（建議 7 分鐘）","w:email",1,{min:80}],["Write for an Academic Discussion（建議 10 分鐘）","w:disc",1,{min:100}]]},
  {n:"Speaking",k:"S",parts:[["Listen and Repeat","repeat",7,{}],["Take an Interview","interview",4,{}]]}]},
gept:{name:"全民英檢（以中級題型為架構）",off:[["聽力（初試）","看圖辨義 5・問答 10・簡短對話 10・簡短談話 10","35 題・約 30 分鐘"],["閱讀（初試）","詞彙 10・段落填空 10・閱讀理解 15","35 題・45 分鐘"],["寫作（複試）","中譯英・英文作文（約 120 字）","40 分鐘"],["口說（複試）","朗讀短文・回答問題・看圖敘述","約 15 分鐘"]],
 secs:[{n:"聽力",k:"L",pace:51,parts:[["第一部分 看圖辨義","pic",3,{spoken:1,dir:"看圖表，聽題目與四個英語敘述，選出最相符的答案。選項只唸不印。"}],["第二部分 問答","qr",5,{dir:"聽一個問句，選出最適當的回答。"}],["第三部分 簡短對話","conv",2,{}],["第四部分 簡短談話","talk",2,{}]]},
  {n:"閱讀",k:"R",pace:77,parts:[["第一部分 詞彙","vocab",6,{}],["第二部分 段落填空","cloze",1,{}],["第三部分 閱讀理解","rc",2,{}]]},
  {n:"寫作",k:"W",time:2400,parts:[["第一部分 中譯英","w:zh",1,{}],["第二部分 英文作文","w:essay",1,{min:100}]]},
  {n:"口說",k:"S",parts:[["朗讀・回答問題・看圖敘述","speak",0,{}]]}]}};
const CHECK={t1:["第一段改寫題目，並有一段概述點出最主要的趨勢","有具體數字與比較","沒有加入個人意見","至少 150 字"],t2:["開頭清楚表明立場","每段一個主旨，搭配理由與例子","有結論呼應立場","至少 250 字"],email:["三項要求都有回應","語氣符合收信對象","有稱呼與結尾署名"],disc:["清楚表達自己的立場","回應或補充其他同學的觀點","有具體理由或例子","至少 100 字"],zh:["時態與主詞動詞一致正確","沒有遺漏原文資訊","用字自然，不逐字直譯"],essay:["有明確主旨句","有理由與具體例子","有結論","約 120 字"]};

function pickSets(type,k,used){
  const list=lvList(),c=lvIdx(),order=list.map((l,i)=>[l,Math.abs(i-c)+(i>c?.1:0)]).sort((a,b)=>a[1]-b[1]).map(x=>x[0]),out=[];
  for(const l of order){for(const s of shuffle(setsOf(l.id).filter(s=>s.type===type&&!used.has(s.key)))){if(out.length>=k)break;used.add(s.key);out.push(s)}if(out.length>=k)break}
  return out;
}
const sentencesOf=ex=>ex.v.map(v=>v[3]).concat(ex.p.map(p=>p[2])).filter(s=>!/["“”]/.test(s));
function genCTW(ex){
  const segs=[],blanks=[];
  pick(sentencesOf(ex).filter(s=>s.split(" ").length>=6),3).forEach(s=>{const W=s.split(" "),ch=pick(W.map((w,i)=>[w,i]).filter(([w,i])=>i>0&&/^[A-Za-z]{5,}[.,!?]?$/.test(w)),2).map(c=>c[1]);
    W.forEach((w,i)=>{if(ch.includes(i)){const m=w.match(/^([A-Za-z]+)([.,!?]?)$/),k=Math.ceil(m[1].length/2);blanks.push({pre:m[1].slice(0,k),ans:m[1].slice(k).toLowerCase(),full:m[1],val:""});segs.push({b:blanks.length-1,post:m[2]})}else segs.push(w)})});
  return [{k:"ctw",segs,blanks}];
}
function genBuild(ex,k){return pick(sentencesOf(ex).filter(s=>{const n=s.split(" ").length;return n>=5&&n<=10}),k).map(s=>{const m=s.match(/^(.*?)([.!?])?$/),w=m[1].split(" ");let sh;do{sh=shuffle(w.map((_,i)=>i))}while(w.length>1&&sh.every((x,i)=>x===i));return {k:"bld",words:w,end:m[2]||".",sh,sel:[]}})}
function genRepeat(ex,k){return pick(sentencesOf(ex).filter(s=>s.split(" ").length<=14),k).sort((a,b)=>a.length-b.length).map(s=>({k:"rep",q:"聽完後，完整複述這個句子。",t:[s],ans:s,prep:0,time:Math.round(5+s.split(" ").length*.6)}))}
const qCount=p=>p.items.reduce((a,it)=>a+(it.k==="set"?it.items.length:it.k==="ctw"?it.blanks.length:(it.k==="w"||it.k==="sp"||it.k==="rep")?0:1),0);
function buildMock(inc){
  const ex=cur(),B=MOCK[st.exam],used=new Set(),P=pool(),WP=pick(X.write[st.exam]||[{}],1)[0];
  const secs=[];
  B.secs.forEach((s,si)=>{if(!inc[si])return;
    const parts=s.parts.map(([n,g,k,o])=>{let items=[];
      if(g==="pic")items=pick(X.pic[st.exam]||[],k).map(x=>({k:"pic",q:x.q||"選出最符合照片的敘述。",o:x.o,a:x.a,pic:x.scene?`<p>${esc(x.scene)}</p>`:x.html,t:x.q?[x.q]:["Look at the picture."],w:"",id:hash(st.exam+"|pic|"+x.o[x.a])}));
      else if(g==="qr")items=pick(P.filter(i=>i.k==="qr"||(i.k==="ls"&&i.t.length===1)),k).map(clone);
      else if(g==="short")items=pick(P.filter(i=>["m","g","vc"].includes(i.k)&&!i.p),k).map(clone);
      else if(g==="vocab")items=pick(P.filter(i=>i.k==="vc"||i.k==="vm"),k).map(clone);
      else if(g==="ctw")items=genCTW(ex);
      else if(g==="build")items=genBuild(ex,k);
      else if(g==="repeat")items=genRepeat(ex,k);
      else if(g==="interview")items=pick(X.interview[st.exam]||[],k).map(q=>({k:"sp",tag:"Take an Interview",q,t:[q],prep:0,time:45}));
      else if(g==="speak")items=ex.s.map(x=>({k:"sp",tag:x.k,q:x.q,read:x.read,prep:x.prep,time:x.time,ans:x.ans,t:/複述|複誦/.test(x.k)?[x.read]:null}));
      else if(g.startsWith("w:")){const w=g.slice(2),src=w==="t1"||w==="t2"?WP[w]:w==="email"||w==="disc"?WP[w]:WP[w];items=src?[{k:"w",w,pr:src,min:o.min,txt:""}]:[]}
      else items=pickSets(g,k,used).map(set=>({k:"set",set,items:setItems(set),t:set.t,type:set.type,title:set.title,text:set.text}));
      return {n,g,o,items}}).filter(p=>p.items.length);
    const nq=parts.reduce((a,p)=>a+qCount(p),0);
    secs.push({n:s.n,k:s.k,src:si,parts,nq,time:s.time||(s.k==="S"?0:Math.max(60,Math.round(nq*s.pace/30)*30))});
  });
  return {exam:st.exam,lv:lvId(),secs,si:0,done:false};
}
let M0=null,RESUME=null;
function saveM(){if(M&&!M.done)RAW.set(K("eng4-mockrun"),JSON.stringify(M,(k,v)=>k==="_u"?undefined:v));else RAW.del(K("eng4-mockrun"))}
(()=>{const sv=ls("eng4-mockrun",null);if(sv&&Array.isArray(sv.secs)&&E[sv.exam]&&!sv.done)RESUME=sv})();
function mock(ex){
  if(M&&!M.done)return mockRun();
  if(M&&M.done)return mockResult(ex);
  const rs=RESUME?`<div class="card resume"><h3 class="h3">你有一份未完成的模擬考</h3><p style="margin:0 0 12px">${esc(MOCK[RESUME.exam].name)}・第 ${RESUME.si+1} / ${RESUME.secs.length} 節（${esc(RESUME.secs[RESUME.si].n)}）${RESUME.secs[RESUME.si].time?`・剩餘 ${fmt(Math.max(0,RESUME.left))}`:""}。關閉頁面期間計時會暫停，已作答的內容都保留著。</p><div class="tools" style="margin:0"><button class="btn" data-act="mkresume">繼續作答</button><button class="btn ghost" data-act="mkdrop">放棄這份</button></div></div>`:"";
  const B=MOCK[st.exam];if(!MINC||MINC.length!==B.secs.length)MINC=B.secs.map(()=>true);
  M0=buildMock(MINC);
  const tot=M0.secs.reduce((a,s)=>a+s.time,0),hs=hist.filter(x=>x.exam===st.exam).slice(-5).reverse();
  return H(ex,"仿真模擬考")+rs+`<p class="lead">依 ${B.name} 的題型、順序與作答規則出題：聽力每段只能播放一次、選項只唸不印的題型照樣只唸、每一節獨立計時，時間到自動交卷進入下一節。</p>
  <div class="mkgrid"><div class="card"><h3 class="h3">正式考試</h3>${B.off.map(([n,d,t])=>`<div class="offrow"><b>${n}</b><span>${d}</span><em>${t}</em></div>`).join("")}<p class="note" style="margin-top:12px">${st.exam==="toefl"?"托福新制的閱讀與聽力為多階段適性測驗，題數與時間會依作答表現調整。":st.exam==="gept"?"全民英檢各級題型略有不同，此處以中級為架構；說寫測驗需先通過聽讀測驗才能報考。":st.exam==="toeic"?"多益口說與寫作是另外一場考試，這裡模擬的是聽力與閱讀。":"Speaking 為與考官一對一面試，這裡用計時題卡模擬。"}</p></div>
  <div class="card"><h3 class="h3">本站模擬考・${ex.L.name}</h3>${B.secs.map((s,i)=>{const m=M0.secs.find(x=>x.src===i);return `<label class="offrow chk"><input type="checkbox" data-minc="${i}" ${MINC[i]?"checked":""}><b>${s.n}</b><span>${m?m.parts.map(p=>`${p.n.replace(/（.*）/,"")} ${p.items[0].k==="w"?"1 篇":p.items[0].k==="sp"||p.items[0].k==="rep"?p.items.length+" 題":qCount(p)+" 題"}`).join("・"):"不考這一節"}</span><em>${m?(m.time?Math.round(m.time/60)+" 分鐘":"每題計時"):""}</em></label>`}).join("")}
  <p class="note" style="margin-top:12px">聽力與閱讀的題數比正式考試少，但每題分配的時間和正式考試相同；寫作與口說維持正式的完整任務與時間。題目優先取自本等級，不夠時從鄰近等級補。</p>
  <div class="tools" style="margin:6px 0 0"><button class="btn" data-act="mkstart" ${M0.secs.length?"":"disabled"}>開始考試${tot?`（約 ${Math.round(tot/60)} 分鐘${M0.secs.some(s=>s.k==="S")?"＋口說":""}）`:""}</button></div></div></div>
  ${hs.length?`<div class="card"><h3 class="h3">最近的模擬考</h3>${hs.map(x=>`<div class="offrow"><b>${esc(x.d)}</b><span>${esc(x.lvn)}</span><em>${x.pct==null?"只考說寫":x.pct+"%"}</em></div>`).join("")}</div>`:""}`;
}
function startSection(keep){
  const s=M.secs[M.si];if(!keep)M.left=s.time;clearInterval(MTI);
  if(s.k==="S"){M.spItems=s.parts.flatMap(p=>p.items.map(it=>Object.assign(it,{part:p.n})));if(!keep)M.spI=0;else{const c=M.spItems[M.spI];if(c){delete c._go;delete c._end}}}
  saveM();
  if(s.time)MTI=setInterval(()=>{M.left--;if(M.left%5===0)saveM();const c=$("mclock");if(c){c.textContent=fmt(Math.max(0,M.left));c.classList.toggle("low",M.left<=60)}if(M.left<=0){flash("時間到，自動交卷");nextSection()}},1000);
}
function nextSection(){stopAudio(true);stopTimer();clearInterval(MTI);M.si++;if(M.si>=M.secs.length)finishMock();else startSection();render();scrollTo({top:0})}
function mockRun(){
  const s=M.secs[M.si],B=MOCK[M.exam];
  let h=`<div class="exhead"><div><b>${esc(B.name)}・${esc(cur().L.name)}</b><span>第 ${M.si+1} / ${M.secs.length} 節：${esc(s.n)}${s.nq?`・${s.nq} 題`:""}</span></div>${s.time?`<div class="clock" id="mclock">${fmt(M.left)}</div>`:""}<button class="btn sm" data-act="mknext">${M.si+1<M.secs.length?"交本節，進入下一節":"交卷"}</button><button class="mini" data-act="mkquit">${M.quit?"確定放棄？再按一次":"放棄考試"}</button></div>`;
  if(s.k==="S")return h+speakRun();
  let num=1;
  s.parts.forEach(p=>{h+=`<section class="part"><h3 class="parth">${esc(p.n)}</h3>${p.o.dir?`<p class="lead">${esc(p.o.dir)}</p>`:""}`;
    p.items.forEach(it=>{
      if(it.k==="set"){h+=setCard(it.set,it.items,{once:s.k==="L",num0:num,wrapper:it});num+=it.items.length}
      else if(it.k==="ctw"){h+=ctwHTML(it,num);num+=it.blanks.length}
      else if(it.k==="bld"){it._num=num++;h+=`<article class="card" id="bc${it._u||(it._u=++UID)}">${buildHTML(it)}</article>`}
      else if(it.k==="w")h+=writeHTML(it);
      else h+=`<article class="card">${itemCard(it,"select",{num:num++,once:s.k==="L",spoken:p.o.spoken})}</article>`;
    });h+="</section>"});
  return h+`<div class="tools"><button class="btn" data-act="mknext">${M.si+1<M.secs.length?"交本節，進入下一節":"交卷"}</button></div>`;
}
function ctwHTML(it,num){if(!it._u)it._u=++UID;REG.set(it._u,{it});
  return `<article class="card"><p class="stem"><span class="num">${num}–${num+it.blanks.length-1}</span>補完缺少字母的單字（每格填入剩下的字母）。</p><p class="ctwp">${it.segs.map(g=>typeof g==="string"?esc(g):`<span class="ctw">${esc(it.blanks[g.b].pre)}<input data-ctw="${it._u}" data-bi="${g.b}" style="--n:${it.blanks[g.b].ans.length}" maxlength="${it.blanks[g.b].ans.length+2}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="補完 ${esc(it.blanks[g.b].pre)} 開頭的單字" value="${esc(it.blanks[g.b].val)}"></span>${esc(g.post)}`).join(" ")}</p></article>`}
function buildHTML(it){if(!it._u)it._u=++UID;REG.set(it._u,{it});
  return `<p class="stem"><span class="num">${it._num}</span>把下列詞語排成正確的句子（點詞語加入，點上方已選的詞語可移除）。</p><div class="bans">${it.sel.length?it.sel.map((ti,j)=>`<button class="tile on" data-bt="${it._u}" data-rm="${j}">${esc(it.words[ti])}</button>`).join(""):'<span class="ph">依序點選下方詞語</span>'}<b>${it.end}</b></div><div class="tiles">${it.sh.filter(ti=>!it.sel.includes(ti)).map(ti=>`<button class="tile" data-bt="${it._u}" data-ti="${ti}">${esc(it.words[ti])}</button>`).join("")}</div>`}
const bldOK=it=>it.sel.length===it.words.length&&it.sel.map(i=>it.words[i]).join(" ")===it.words.join(" ");
function chartSVG(c){
  const W=620,Hh=280,pl=44,pb=40,pt=34,max=Math.ceil(Math.max(...c.series.flatMap(s=>s[1]))/10)*10||10,gw=(W-pl-10)/c.labels.length,bw=Math.min(36,(gw-16)/c.series.length),col=["#1d6fd6","#ff6b3d","#2e9e5b","#9b59b6"];
  let g=`<svg class="chart" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="長條圖"><g font-size="12" fill="currentColor">`;
  for(let i=0;i<=4;i++){const y=pt+(Hh-pt-pb)*(1-i/4);g+=`<line x1="${pl}" x2="${W-10}" y1="${y}" y2="${y}" stroke="currentColor" stroke-opacity=".15"/><text x="${pl-6}" y="${y+4}" text-anchor="end">${max*i/4}</text>`}
  c.labels.forEach((lb,li)=>{const x0=pl+li*gw+(gw-bw*c.series.length)/2;c.series.forEach((s,si)=>{const v=s[1][li],h=(Hh-pt-pb)*v/max;g+=`<rect x="${x0+si*bw}" y="${Hh-pb-h}" width="${bw-3}" height="${h}" fill="${col[si]}" rx="2"/><text x="${x0+si*bw+bw/2-1}" y="${Hh-pb-h-4}" text-anchor="middle" font-size="11">${v}</text>`});g+=`<text x="${pl+li*gw+gw/2}" y="${Hh-pb+18}" text-anchor="middle">${esc(lb)}</text>`});
  g+=c.series.map((s,si)=>`<rect x="${pl+si*120}" y="8" width="12" height="12" fill="${col[si]}"/><text x="${pl+si*120+18}" y="18">${esc(s[0])}</text>`).join("")+`<text x="${W-10}" y="18" text-anchor="end" opacity=".7">單位：${esc(c.unit)}</text></g></svg>`;
  return g;
}
function promptHTML(it){const p=it.pr;
  if(it.w==="t1")return `<p>${esc(p.title)}</p>${chartSVG(p.chart)}<p>Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.</p><p class="note" style="margin:0">圖表數據為練習用的虛構資料。</p>`;
  if(it.w==="t2")return `<p>${esc(p)}</p><p>Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.</p>`;
  if(it.w==="email")return `<p>${esc(p.s)}</p><p>In your email, do the following:</p><ul>${p.tasks.map(t=>`<li>${esc(t)}</li>`).join("")}</ul><p>Write as much as you can and in complete sentences.</p>`;
  if(it.w==="disc")return `<p><b>Your professor:</b> ${esc(p.prof)}</p><div class="post"><b>${esc(p.a[0])}:</b> ${esc(p.a[1])}</div><div class="post"><b>${esc(p.b[0])}:</b> ${esc(p.b[1])}</div><p>Make a contribution to the discussion in your own words. An effective response will contain at least 100 words.</p>`;
  if(it.w==="zh")return `<p>請將下列中文翻譯成英文：</p><div class="readbox" style="font-family:inherit">${esc(p)}</div>`;
  return `<p>${esc(p)}</p>`;
}
function writeHTML(it){if(!it._u)it._u=++UID;REG.set(it._u,{it});
  return `<article class="card">${promptHTML(it)}<textarea rows="10" data-wt="${it._u}" aria-label="作答區" spellcheck="false">${esc(it.txt)}</textarea><div class="wc" id="wc${it._u}">${wcount(it.txt)} 字${it.min?`（建議至少 ${it.min} 字）`:""}</div></article>`}
function speakRun(){
  const L=M.spItems,i=M.spI;
  if(i>=L.length)return `<div class="card"><h3 class="h3">口說測驗完成</h3><p>按上方「${M.si+1<M.secs.length?"交本節，進入下一節":"交卷"}」繼續。</p></div>`;
  const it=L[i],heard=it.k==="rep"||(it.k==="sp"&&it.tag==="Take an Interview");
  return `<article class="card"><span class="tag">${esc(it.part)}・第 ${i+1} / ${L.length} 題</span>
  ${heard?`<p class="prompt">${it._go?"":"按「開始」後題目會唸出來，聽完自動開始計時。"}${it._go&&it.k==="sp"?esc(it.q):""}</p>`:`<p class="prompt">${esc(it.q)}</p>${it.read&&!/複述|複誦/.test(it.tag)?`<div class="readbox">${esc(it.read)}</div>`:""}`}
  <div class="timer"><button class="btn" data-act="spgo" ${it._go?"disabled":""}>${it._go?"進行中":"開始"}</button>${timerUI("m",it.prep,it.time)}</div><div class="track"><i id="trm"></i></div>
  <div class="srbox" id="srm">${it.trans!=null?srHTML({txt:it.trans,err:it.err,res:it.score}):""}</div>
  <p class="meta" style="margin:10px 0">${MICI}語音辨識：${recAvail()?(st.mic?"開啟，作答時間內會自動辨識你說的話":"關閉"):"這個瀏覽器無法使用"}${recAvail()&&!it._go?` <button class="mini" data-act="mictog">${st.mic?"關閉":"開啟"}</button>`:""}</p>
  <div class="tools"><button class="btn ${it._end?"":"ghost"}" data-act="spnext">${i+1<L.length?"下一題":"完成口說"}</button></div></article>`;
}
function finishMock(){
  clearInterval(MTI);M.done=true;saveM();let tot=0,ok=0;
  M.res=M.secs.map(s=>{const r={parts:[],wrong:[]};
    s.parts.forEach(p=>{let a=0,n=0;p.items.forEach(it=>{
      const mcs=it.k==="set"?it.items:["ctw","bld","w","sp","rep"].includes(it.k)?[]:[it];
      mcs.forEach(q=>{n++;const g=q._picked===q.a;if(g)a++;else r.wrong.push(q);srsRec(q,g,true)});
      if(it.k==="ctw")it.blanks.forEach(b=>{n++;if(b.val.trim().toLowerCase()===b.ans)a++;else r.wrong.push({ctw:b})});
      if(it.k==="bld"){n++;if(bldOK(it))a++;else r.wrong.push({bld:it})}});
      if(n)r.parts.push({n:p.n,a,t:n});tot+=n;ok+=a});
    return r});
  saveSRS();ss("eng4-days",days);
  M.pct=tot?Math.round(ok/tot*100):null;M.ok=ok;M.tot=tot;
  const L=cur().L;hist.push({exam:M.exam,lv:L.id,lvn:L.name,d:new Date().toLocaleDateString("zh-TW"),pct:M.pct});hist=hist.slice(-40);ss("eng4-mock",hist);
  if(M.pct!=null){const b=pass[M.exam]||(pass[M.exam]={});if(b[L.id]==null||M.pct>b[L.id]){b[L.id]=M.pct;ss("eng4-pass",pass)}}
}
function wrongLine(q){
  if(q.ctw)return `<div class="wrongl">${esc(q.ctw.pre)}<b>${esc(q.ctw.ans)}</b>（${esc(q.ctw.full)}）— 你填：${esc(q.ctw.val||"未作答")}</div>`;
  if(q.bld)return `<div class="wrongl">正確句子：<b>${esc(q.bld.words.join(" ")+q.bld.end)}</b><br>你排的：${esc(q.bld.sel.map(i=>q.bld.words[i]).join(" ")||"未作答")}</div>`;
  return `<div class="wrongl">${q.title?`【${esc(q.title)}】`:""}${esc(q.q)}<br>你選：${q._picked==null?"未作答":esc(q.o[q._picked])} → 正解：<b>${esc(q.o[q.a])}</b>。${esc(q.w||"")}${q.t?`<br><span class="meta">原文：${esc(q.t.join(" "))}</span>`:""}</div>`;
}
function mockResult(ex){
  const L=ex.L,list=lvList(),i=lvIdx();let adv="";
  if(M.pct!=null)adv=M.pct>=80?`答對 8 成以上，${L.name}這一級算通過了！`+(i+1<list.length?`可以挑戰「${list[i+1].name}」。`:""):M.pct>=60?`接近${L.name}的水準，把錯題在「記憶複習」練熟就能更穩。`:`這一級目前還有點吃力，建議先多做本級的短題練習${i>0?`，或先挑戰「${list[i-1].name}」`:""}。`;
  let h=H(ex,"模擬考結果")+`<div class="score">${M.pct!=null?`<b>${M.pct}%</b><div>選擇與填答題答對 ${M.ok} / ${M.tot}<br>${adv}</div>`:`<div>這次只考了寫作或口說，請對照下方的檢核表自我評估。</div>`}</div>`;
  M.res.forEach((r,si)=>{const s=M.secs[si];h+=`<article class="card"><h3 class="h3">${esc(s.n)}</h3>`;
    r.parts.forEach(p=>h+=`<div class="prow"><span>${esc(p.n)}</span><div class="pbar"><i style="width:${p.a/p.t*100}%"></i></div><b>${p.a} / ${p.t}</b></div>`);
    if(r.wrong.length)h+=`<details><summary>看錯題與解析（${r.wrong.length}）</summary>${r.wrong.map(wrongLine).join("")}</details>`;
    if(s.k==="W")s.parts.forEach(p=>p.items.filter(it=>it.k==="w").forEach(it=>{const n=wcount(it.txt);h+=`<div class="q"><p class="stem">${esc(p.n)}：${n} 字${it.min?(n>=it.min?" ✓":`（未達建議的 ${it.min} 字）`):""}</p>${it.txt?`<div class="passage" style="white-space:pre-wrap">${esc(it.txt)}</div>`:"<p>未作答。</p>"}<p><b>自我檢核：</b></p><ul>${CHECK[it.w].map(c=>`<li>${c}</li>`).join("")}</ul>${it.txt?`<button class="mini" data-copy="${it._u}">複製我的作答</button>`:""}</div>`}));
    if(s.k==="S")h+=`<p>朗讀與複述題依語音辨識計算準確度；開放式回答看長度、語速、連接詞與關鍵字。辨識只能判斷別人聽不聽得懂，請再對照標準答案自我檢查。</p>${(M.spItems||s.parts.flatMap(p=>p.items)).map(x=>`<div class="q"><p class="stem">${esc(x.tag||x.part||"")}：${esc(x.q.length>70?x.q.slice(0,70)+"…":x.q)}</p>${x.trans!=null?srHTML({txt:x.trans,err:x.err,res:x.score}):'<p class="meta">這題沒有語音辨識紀錄。</p>'}${x.k==="rep"?`<details><summary>原句</summary><p>${esc(x.t[0])}</p></details>`:x.ans&&isEn(x.ans)?`<details><summary>標準答案</summary><p>${esc(x.ans)}</p></details>`:""}</div>`).join("")}`;
    h+="</article>"});
  return h+`<p class="note">答錯的題目已排進「記憶複習」，10 分鐘後就會再出現。</p><div class="tools"><button class="btn" data-act="mkagain">再考一次（換一組題目）</button><button class="btn ghost" data-act="mkclose">回到模擬考首頁</button></div>`;
}

/* ======== 事件 ======== */
const resetPractice=()=>{SPR=null;RVR=null;LP={open:null,reveal:false};if(M&&M.done)M=null;MINC=null;CLR=false};
document.addEventListener("click",e=>{
  {const ab=e.target.closest(".ansbox.hid");if(ab&&!ab.classList.contains("show")&&!e.target.closest("button")){ab.classList.add("show");return}}
  {const ws=e.target.closest(".w,[data-lkp]");if(ws&&!(M&&!M.done)){openLook(ws.dataset.lkp||ws.textContent,ws);return}}
  if(LKW&&!e.target.closest("#lk"))closeLook();
  if(e.target.closest("[data-fc]")&&!e.target.closest("button")){e.target.closest("[data-fc]").classList.toggle("show");return}
  const t=e.target.closest("button,.zh");if(!t)return;
  if(t.classList.contains("zh")){t.classList.toggle("show");return}
  const d=t.dataset;
  if(d.exam){st.exam=d.exam;resetPractice();render();snap()}
  else if(d.lv){st.lv[st.exam]=d.lv;resetPractice();render();snap()}
  else if(d.sec)setSec(d.sec)
  else if(d.grp){const g=GRP.find(x=>x[0]===d.grp);setSec(g[2].includes(st.sec)?st.sec:(st.gsub&&st.gsub[d.grp])||g[2][0])}
  else if(d.vmode){st.vmode=d.vmode;render();snap()}
  else if(d.fcgo){const w=$("fcw");if(w)w.scrollBy({left:(+d.fcgo)*w.clientWidth*.9,behavior:"smooth"})}
  else if(d.say){if(AUD.on&&AUD.lab===short(d.say)){stopAudio();return}speak([d.say],null,null,{label:short(d.say)})}
  else if(d.play){if(d.stop){stopAudio();return}const r=REG.get(+d.play);if(!r)return;const it=r.it;if(r.once){if(it._played)return;it._played=true;saveM()}
    let lines=it.t||[];if(r.spoken)lines=lines.concat(ordOf(it).map((i,j)=>`(${L4[j]}) ${it.o[i]}`));speak(lines,"acc"+it._u,null,{src:it._u,label:short(it.title||it.q)})}
  else if(d.it){const r=REG.get(+d.it);if(!r)return;const it=r.it,o=+d.o;
    if(r.mode==="instant"){if(it._picked!=null)return;it._picked=o;const ok=o===it.a;try{navigator.vibrate&&navigator.vibrate(ok?18:[40,60,40])}catch(x){}srsRec(it,ok);if(r.ctx&&ok)r.ctx.ok++;render()}
    else if(r.mode==="select"){it._picked=o;t.parentElement.querySelectorAll(".opt").forEach(b=>b.classList.toggle("sel",b===t));if(M&&!M.done)saveM()}}
  else if(d.bt){const r=REG.get(+d.bt);if(!r)return;const it=r.it;if(d.ti!=null)it.sel.push(+d.ti);else it.sel.splice(+d.rm,1);const c=$("bc"+it._u);if(c)c.innerHTML=buildHTML(it);saveM()}
  else if(d.timer){const i=+d.timer,s=cur().s[i];
    if(tm&&tm.id==="s"+i){stopTimer();if(REC.on&&REC.id==="s"+i)recStop();t.textContent="開始計時";return}
    if(REC.on)recStop(true);document.querySelectorAll("[data-timer]").forEach(b=>b.textContent="開始計時");t.textContent="停止";try{actx=actx||new (window.AudioContext||window.webkitAudioContext)()}catch(x){}
    const useMic=st.mic&&recAvail();if(useMic&&DICTN)spRec(i,true);
    runTimer("s"+i,s.prep,s.time,()=>{t.textContent="再練一次";if(REC.on&&REC.id==="s"+i)recStop()},()=>{if(useMic){if(DICTN)recOpenGate();else spRec(i,false)}})}
  else if(d.rec!=null){const i=+d.rec;if(REC.on&&REC.id==="s"+i){recStop();return}stopTimer();document.querySelectorAll("[data-timer]").forEach(b=>b.textContent="開始計時");try{actx=actx||new (window.AudioContext||window.webkitAudioContext)()}catch(x){}beep();spRec(i,false)}
  else if(d.addv){const it=pool().find(i=>i.k==="vm"&&i.word===d.addv);if(it){srsAdd(it);t.disabled=true;t.textContent="✓ 已在複習中";flash("已加入記憶複習，10 分鐘內就會出現")}}
  else if(d.spc){SPF.c=d.spc;render()}
  else if(d.spn){SPF.n=+d.spn;render()}
  else if(d.lpo){LP={open:d.lpo,reveal:false};const s=findSet(d.lpo);if(s)s._p=null;render();scrollTo({top:document.querySelector(".bar").offsetTop})}
  else if(d.minc!=null){/* change 事件處理 */}
  else if(d.copy){const r=REG.get(+d.copy);if(r)navigator.clipboard?.writeText(r.it.txt).then(()=>flash("已複製"),()=>flash("無法複製，請手動選取"))}
  else if(d.act)act(d.act,t);
});
function setSec(s,fromHash){
  if(M&&!M.done&&s!=="mk"){flash("考試進行中，請先交卷或放棄考試");if(fromHash)try{history.replaceState(null,"","#mk")}catch(e){}return}
  const g=grpOf(s);if(g){st.gsub=st.gsub||{};st.gsub[g[0]]=s}
  if(st.sec!==s){st.sec=s;CLR=false;render();snap();if(!fromHash)try{history.pushState(null,"","#"+s)}catch(e){}}
  const top=innerWidth<=720?$("main"):document.querySelector(".bar");if(top&&scrollY>top.offsetTop)scrollTo({top:top.offsetTop})
}
addEventListener("popstate",()=>{const h=location.hash.slice(1);if(SECS.some(x=>x[0]===h)&&h!==st.sec)setSec(h,true)});
function act(a,t){
  if(a==="acct"){if(M&&!M.done)return flash("考試進行中，交卷後再切換帳號");return openAcct()}
  const P=pool();
  if(a==="goal"){const id=lvId();if(goals[st.exam]===id)delete goals[st.exam];else goals[st.exam]=id;ss("eng4-goal",goals);render()}
  else if(a==="hide"){st.hide=!st.hide;render();snap()}
  else if(a==="vpractice"){SPF.c="vocab";SPR=null;st.sec="sp";render();snap()}
  else if(a==="regrade"){P.forEach(i=>{delete i._picked;delete i._ord});render()}
  else if(a==="spstart"||a==="spagain"){const L=P.filter(i=>SPF.c==="all"||i.c===SPF.c);if(!L.length)return flash("這個題型沒有題目");SPR={src:"sp",list:pick(L,SPF.n).map(clone),i:0,ok:0};render()}
  else if(a==="spquit"){SPR=null;render()}
  else if(a==="next"){const R=st.sec==="sp"?SPR:RVR;if(R){R.i++;render()}}
  else if(a==="rvstart"||a==="rvearly"||a==="rvagain"){const now=Date.now();let L=Object.entries(srs).filter(([k,r])=>r.it.exam===st.exam&&(a==="rvearly"?r.due>now&&r.due<=now+864e5:r.due<=now)).sort((x,y)=>x[1].due-y[1].due).slice(0,20);
    if(!L.length){RVR=null;render();return flash("目前沒有到期的題目")}RVR={src:"rv",list:L.map(([k,r])=>Object.assign({},r.it,{id:k})),i:0,ok:0};render()}
  else if(a==="rvquit"){RVR=null;render()}
  else if(a==="rvclear"){if(!CLR){CLR=true;render();return}for(const k in srs)if(srs[k].it.exam===st.exam)delete srs[k];saveSRS();CLR=false;render()}
  else if(a==="lpback"){LP={open:null,reveal:false};render()}
  else if(a==="lpcheck"){const s=findSet(LP.open);if(!s)return;s._p.forEach(it=>srsRec(it,it._picked===it.a,true));saveSRS();LP.reveal=true;render();scrollTo({top:document.querySelector(".bar").offsetTop})}
  else if(a==="lpredo"){const s=findSet(LP.open);if(s)s._p=null;LP.reveal=false;render()}
  else if(a==="mkstart"){RESUME=null;M=M0;M.si=0;M.done=false;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)()}catch(x){}startSection();render();scrollTo({top:0})}
  else if(a==="mknext"){if(!t.dataset.sure&&M.secs[M.si].k!=="S"){t.dataset.sure=1;t.textContent="確定交出這一節？再按一次";return}nextSection()}
  else if(a==="mkquit"){if(!M.quit){M.quit=true;t.textContent="確定放棄？再按一次";return}stopAudio(true);clearInterval(MTI);stopTimer();M=null;saveM();render()}
  else if(a==="mkresume"){M=RESUME;RESUME=null;st.exam=M.exam;st.lv[M.exam]=M.lv;delete M.quit;startSection(true);render();scrollTo({top:0})}
  else if(a==="mkdrop"){RESUME=null;RAW.del(K("eng4-mockrun"));render()}
  else if(a==="mictog"){st.mic=!st.mic;snap();if(M&&!M.done)$("main").innerHTML=mockRun();else render()}
  else if(a==="anstog"){st.hideAns=!st.hideAns;snap();render()}
  else if(a==="audpause")pauseAudio()
  else if(a==="audstop")stopAudio()
  else if(a==="mkagain"){M=null;render()}
  else if(a==="mkclose"){M=null;render()}
  else if(a==="spgo"){const it=M.spItems[M.spI];it._go=true;$("main").innerHTML=mockRun();
    const useMic=st.mic&&recAvail();if(useMic&&DICTN)mRec(it,true);
    const go=()=>runTimer("m",it.prep,it.time,()=>{it._end=true;const b=document.querySelector('[data-act="spnext"]');if(b)b.classList.remove("ghost");if(REC.on&&REC.id==="m")recStop()},()=>{if(useMic){if(DICTN)recOpenGate();else mRec(it,false)}});
    if(it.t&&it.t[0]){let fired=false;const f=()=>{if(!fired){fired=true;go()}};speak(it.t,null,f,{label:"口說題目",onStop:f});setTimeout(f,(it.t.join(" ").split(" ").length/2.2/st.rate+4)*1000)}else go()}
  else if(a==="spnext"){stopTimer();stopAudio(true);if(REC.on&&REC.id==="m")recStop();M.spI++;$("main").innerHTML=mockRun()}
}
document.addEventListener("scroll",e=>{const w=e.target;if(w&&w.id==="fcw"){const n=Math.round(w.scrollLeft/(w.firstElementChild?w.firstElementChild.offsetWidth+14:1))+1,c=$("fcn");if(c)c.textContent=`${Math.min(n,w.children.length)} / ${w.children.length}`}},true);
document.addEventListener("change",e=>{const t=e.target;
  if(t.dataset.minc!=null){MINC[+t.dataset.minc]=t.checked;render()}
  else if(t.id==="acc"){st.acc=t.value;fillAcc();snap()}});
document.addEventListener("input",e=>{const t=e.target;
  if(t.id==="vq"){const k=t.value.trim().toLowerCase();document.querySelectorAll("#vgrid .card").forEach(c=>c.style.display=!k||c.dataset.k.includes(k)?"":"none")}
  else if(t.id==="rate"){st.rate=+t.value;$("rateOut").textContent=st.rate.toFixed(1)+"×";snap()}
  else if(t.dataset.ctw){const r=REG.get(+t.dataset.ctw);if(r)r.it.blanks[+t.dataset.bi].val=t.value}
  else if(t.dataset.wt){const r=REG.get(+t.dataset.wt);if(r){r.it.txt=t.value;const w=$("wc"+r.it._u);if(w)w.textContent=`${wcount(t.value)} 字${r.it.min?`（建議至少 ${r.it.min} 字）`:""}`}}});
addEventListener("pagehide",()=>saveM());
document.addEventListener("keydown",e=>{
  const tg=e.target,typing=/INPUT|TEXTAREA|SELECT/.test(tg.tagName);
  if(e.key==="Escape"&&LKW){closeLook();e.preventDefault();return}
  if(e.key==="Escape"&&ACCT){if(ACCT.mode!=="welcome")closeAcct();e.preventDefault();return}
  if(ACCT)return;
  if(e.key==="Escape"&&AUD.on){stopAudio();e.preventDefault();return}
  if(typing||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key===" "&&AUD.on&&tg.tagName!=="BUTTON"){pauseAudio();e.preventDefault();return}
  const R=st.sec==="sp"?SPR:st.sec==="rv"?RVR:null;if(!R||R.i>=R.list.length)return;
  const it=R.list[R.i],k=e.key.toLowerCase();
  if(it._picked==null){const n="1234".indexOf(k)>=0?"1234".indexOf(k):"abcd".indexOf(k);if(k.length===1&&n>=0){const b=document.querySelectorAll("#main .opts .opt")[n];if(b){b.click();e.preventDefault()}}}
  else if(e.key==="Enter"||e.key==="ArrowRight"){const b=document.querySelector('#main [data-act="next"]');if(b){b.click();e.preventDefault()}}
  if(k==="p"){const b=document.querySelector("#main [data-play]");if(b){b.click();e.preventDefault()}}
});
setInterval(()=>{if(!(M&&!M.done)&&!tm){const n=dueList().length,b=document.querySelector('[data-sec="rv"]');if(b){const cur2=b.querySelector(".badge");if((cur2?+cur2.textContent:0)!==n)b.innerHTML="記憶複習"+(n?`<span class="badge">${n}</span>`:"")}}},30000);

function snap(){const o={exam:st.exam,sec:st.sec,rate:st.rate,hide:st.hide,lv:st.lv,acc:st.acc,vmode:st.vmode,gsub:st.gsub,mic:st.mic,hideAns:st.hideAns};ss("eng4-st",o);window.claude?.hot?.snapshot?.(()=>o)}
function applySt(d){
  if(!d||!Object.keys(d).length)d=ls("eng4-st",{});
  if(d&&E[d.exam])st.exam=d.exam;
  if(d&&SECS.some(s=>s[0]===d.sec))st.sec=d.sec;else if(d&&d.sec==="m")st.sec="sp";else if(d&&d.sec==="w")st.sec="rv";
  if(d&&d.rate){st.rate=+d.rate;$("rate").value=d.rate;$("rateOut").textContent=st.rate.toFixed(1)+"×"}
  if(d){st.hide=!!d.hide;if(d.lv&&typeof d.lv==="object")st.lv=d.lv;if(d.acc&&(d.acc==="mix"||ACC[d.acc]))st.acc=d.acc;if(d.vmode==="card")st.vmode="card";if(d.gsub&&typeof d.gsub==="object")st.gsub=d.gsub;if(typeof d.mic==="boolean")st.mic=d.mic;st.hideAns=!!d.hideAns}
  {const h=location.hash.slice(1);if(SECS.some(x=>x[0]===h))st.sec=h}
  if(RESUME){st.exam=RESUME.exam;st.sec="mk"}
}
function start(d){applySt(d);render();snap();if(NEWUSER){NEWUSER=false;openAcct("welcome")}}

/* ===== 帳號畫面 ===== */
let ACCT=null;
const initial=n=>(String(n).trim()[0]||"?").toUpperCase();
const avatar=(p,s=36)=>`<span class="av" style="background:${p.color};width:${s}px;height:${s}px;font-size:${s*.45}px" aria-hidden="true">${esc(initial(p.name))}</span>`;
function drawMe(){const p=me(),b=$("me");if(b&&p)b.innerHTML=`${avatar(p,30)}<span class="mename">${esc(p.name)}</span>`}
function statsOf(id){let srsN=0,done=0;try{srsN=Object.keys(JSON.parse(RAW.get(K("eng4-srs",id))||"{}")).length;done=Object.values(JSON.parse(RAW.get(K("eng4-days",id))||"{}")).reduce((x,y)=>x+y,0)}catch(e){}return {srsN,done}}
function loadAll(){
  stopAudio(true);stopTimer();clearInterval(MTI);
  goals=ls("eng4-goal",{});pass=ls("eng4-pass",{});hist=ls("eng4-mock",[]);srs=ls("eng4-srs",{});days=ls("eng4-days",{});
  const sv=ls("eng4-mockrun",null);RESUME=sv&&Array.isArray(sv.secs)&&E[sv.exam]&&!sv.done?sv:null;
  M=null;SPR=null;RVR=null;LP={open:null,reveal:false};MINC=null;CLR=false;VORD=null;for(const k in POOL)delete POOL[k];
  st={exam:"toeic",sec:"v",rate:0.9,hide:false,lv:{},acc:"mix",vmode:"list",mic:true,hideAns:false};$("rate").value=.9;$("rateOut").textContent="0.9×";
  applySt(ls("eng4-st",{}));render();snap();
}
function switchTo(id){if(M&&!M.done)saveM();PROF.cur=id;const p=me();p.last=Date.now();saveProf();loadAll();closeAcct();flash(`已切換到「${p.name}」`)}
function openAcct(mode){ACCT={mode:mode||"list",edit:null,del:null,exp:null,color:COLORS[(PROF.list.length)%COLORS.length]};drawAcct();$("acct").hidden=false;document.body.style.overflow="hidden";setTimeout(()=>{const f=$("acct").querySelector("input:not([type=radio]),button");f&&f.focus()},30)}
function closeAcct(){ACCT=null;$("acct").hidden=true;document.body.style.overflow="";const b=$("me");b&&b.focus()}
const colorPick=sel=>`<div class="cpick" role="radiogroup" aria-label="帳號顏色">${COLORS.map(c=>`<button type="button" role="radio" aria-checked="${c===sel}" aria-label="顏色" data-color="${c}" style="background:${c}"></button>`).join("")}</div>`;
function drawAcct(){
  const A=ACCT,box=$("acctbox");if(!A)return;
  if(A.mode==="welcome"){box.innerHTML=`<div class="shead"><h2 id="acth">歡迎！先建立你的帳號</h2></div>
    <p class="lead">練習紀錄、記憶複習、目標等級和模擬考成績都會存在你的帳號裡。家人或同學用同一台裝置時，各自建立帳號就不會混在一起。</p>
    <form id="pform" data-mode="welcome"><label class="flabel" for="pname">你的名字</label><input id="pname" class="search" maxlength="16" placeholder="例如：小明" autocomplete="nickname" required>
    <label class="flabel">頭像顏色</label>${colorPick(A.color)}
    <div class="tools" style="margin:18px 0 0"><button class="btn">建立帳號，開始練習</button><button type="button" class="btn ghost" data-act="acskip">先不用</button></div></form>`;return}
  const list=PROF.list.slice().sort((x,y)=>(y.id===PROF.cur)-(x.id===PROF.cur)||(y.last||0)-(x.last||0));
  box.innerHTML=`<div class="shead"><h2 id="acth">帳號管理</h2><button class="mini" data-act="acclose">關閉</button></div>
  <p class="lead">每個帳號有自己的練習紀錄、記憶複習、目標與模擬考成績。帳號存在這台裝置的瀏覽器裡，要換裝置請用下方的備份碼。</p>
  <div class="plist">${list.map(p=>{const s=statsOf(p.id),cur=p.id===PROF.cur;
    if(A.edit===p.id)return `<form class="pcard" id="rform" data-id="${p.id}">${avatar(p,44)}<div class="pmain"><input id="rname" class="search" maxlength="16" value="${esc(p.name)}" aria-label="新名字" required>${colorPick(A.ecolor||p.color)}</div><div class="pbtns"><button class="btn sm">儲存</button><button type="button" class="mini" data-act="acedit" data-id="">取消</button></div></form>`;
    return `<div class="pcard${cur?" cur":""}">${avatar(p,44)}<div class="pmain"><b>${esc(p.name)}${cur?'<span class="tag" style="margin:0 0 0 8px">使用中</span>':""}</b><span class="meta">記憶庫 ${s.srsN} 題・累計練習 ${s.done} 題${p.last?`・最後使用 ${new Date(p.last).toLocaleDateString("zh-TW")}`:""}</span></div>
    <div class="pbtns">${cur?"":`<button class="btn sm" data-act="acswitch" data-id="${p.id}">切換</button>`}<button class="mini" data-act="acedit" data-id="${p.id}">改名</button>${PROF.list.length>1?`<button class="mini" data-act="acdel" data-id="${p.id}">${A.del===p.id?"確定刪除？再按一次":"刪除"}</button>`:""}</div></div>`}).join("")}</div>
  ${A.del?`<p class="note" style="margin:0 0 10px">刪除後，這個帳號的所有紀錄都會消失，無法復原。建議先匯出備份。</p>`:""}
  <form id="pform" data-mode="new" class="card"><h3 class="h3">新增帳號</h3><input id="pname" class="search" style="width:100%" maxlength="16" placeholder="名字，例如：小明" aria-label="新帳號名字" required>
  <label class="flabel">頭像顏色</label>${colorPick(A.color)}<div class="tools" style="margin:14px 0 0"><button class="btn">建立並切換</button></div></form>
  <div class="card"><h3 class="h3">備份與換裝置</h3><p style="margin:0 0 12px">把「${esc(me().name)}」匯出成備份碼，到另一台裝置或瀏覽器匯入，就能接著練。</p>
  <div class="tools" style="margin:0"><button class="btn ghost" data-act="acexp">匯出目前帳號</button><button class="btn ghost" data-act="acimp">匯入備份</button></div>
  ${A.exp==="out"?`<textarea id="expbox" rows="5" readonly style="margin-top:12px">${esc(exportCode())}</textarea><div class="tools" style="margin:10px 0 0"><button class="btn sm" data-act="accopy">複製備份碼</button><button class="btn sm ghost" data-act="acdl">下載成檔案</button></div>`:""}
  ${A.exp==="in"?`<textarea id="impbox" rows="5" style="margin-top:12px" placeholder="貼上備份碼，或選擇備份檔案"></textarea><div class="tools" style="margin:10px 0 0"><label class="btn sm ghost" style="cursor:pointer">選擇檔案<input type="file" id="impfile" accept=".json,.txt,application/json,text/plain" hidden></label><button class="btn sm" data-act="acdoimp">匯入成新帳號</button></div>`:""}</div>`;
}
function exportCode(){const p=me(),data={};DATA_KEYS.forEach(k=>{const v=RAW.get(K(k));if(v!=null&&k!=="eng4-wrong")data[k]=v});return JSON.stringify({app:"eng4",v:1,name:p.name,color:p.color,at:new Date().toISOString(),data})}
function importCode(txt){
  let o;try{o=JSON.parse(String(txt).trim())}catch(e){return flash("備份碼格式不正確")}
  if(!o||o.app!=="eng4"||typeof o.data!=="object")return flash("這不是本網站的備份碼");
  let name=String(o.name||"匯入的帳號").slice(0,16);if(PROF.list.some(p=>p.name===name))name=(name.slice(0,12)+"（匯入）");
  const id=newId();let ok=true;
  for(const k of DATA_KEYS)if(typeof o.data[k]==="string")ok=RAW.set(K(k,id),o.data[k])&&ok;
  if(!ok){DATA_KEYS.forEach(k=>RAW.del(K(k,id)));return flash("瀏覽器儲存空間不足，匯入失敗")}
  PROF.list.push({id,name,color:COLORS.includes(o.color)?o.color:COLORS[0],created:Date.now(),last:Date.now()});switchTo(id);
}
function acctAct(a,t){
  const A=ACCT;if(!A)return;const id=t.dataset.id;
  if(a==="acclose"||a==="acskip")closeAcct();
  else if(a==="acswitch")switchTo(id);
  else if(a==="acedit"){A.edit=id||null;A.ecolor=null;A.del=null;drawAcct();const f=$("rname");f&&f.focus()}
  else if(a==="acdel"){if(A.del!==id){A.del=id;drawAcct();return}
    DATA_KEYS.forEach(k=>RAW.del(K(k,id)));PROF.list=PROF.list.filter(p=>p.id!==id);const wasCur=PROF.cur===id;if(wasCur)PROF.cur=PROF.list[0].id;saveProf();A.del=null;
    if(wasCur){loadAll();flash(`已刪除帳號，切換到「${me().name}」`)}else flash("已刪除帳號");drawAcct()}
  else if(a==="acexp"){A.exp=A.exp==="out"?null:"out";drawAcct()}
  else if(a==="acimp"){A.exp=A.exp==="in"?null:"in";drawAcct()}
  else if(a==="accopy"){const v=$("expbox").value;(navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(()=>flash("已複製備份碼"),()=>{$("expbox").select();flash("請長按或用 Ctrl+C 複製")})}
  else if(a==="acdl"){try{const b=new Blob([exportCode()],{type:"application/json"}),u=URL.createObjectURL(b),l=document.createElement("a");l.href=u;l.download=`英檢練習備份-${me().name}.json`;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}catch(e){flash("這裡無法下載檔案，請改用「複製備份碼」")}}
  else if(a==="acdoimp"){const v=$("impbox").value;if(!v.trim())return flash("請先貼上備份碼或選擇檔案");importCode(v)}
}
document.addEventListener("submit",e=>{const f=e.target;if(!ACCT)return;e.preventDefault();
  if(f.id==="pform"){const name=$("pname").value.trim().slice(0,16);if(!name)return;
    if(f.dataset.mode==="welcome"){const p=me();p.name=name;p.color=ACCT.color;saveProf();closeAcct();render();flash(`歡迎，${name}！`);return}
    const id=newId();PROF.list.push({id,name,color:ACCT.color,created:Date.now(),last:Date.now()});switchTo(id)}
  else if(f.id==="rform"){const p=PROF.list.find(x=>x.id===f.dataset.id),name=$("rname").value.trim().slice(0,16);if(p&&name){p.name=name;if(ACCT.ecolor)p.color=ACCT.ecolor;saveProf();ACCT.edit=null;drawAcct();drawMe()}}});
$("acct").addEventListener("click",e=>{
  if(e.target.id==="acct")return closeAcct();
  const c=e.target.closest("[data-color]");if(c){if(ACCT.edit)ACCT.ecolor=c.dataset.color;else ACCT.color=c.dataset.color;c.parentElement.querySelectorAll("[data-color]").forEach(x=>x.setAttribute("aria-checked",x===c));return}
  const b=e.target.closest("[data-act]");if(b){e.stopPropagation();acctAct(b.dataset.act,b)}},true);
$("acct").addEventListener("change",e=>{if(e.target.id==="impfile"){const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{$("impbox").value=r.result};r.readAsText(f)}});
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
try{if("serviceWorker" in navigator&&location.protocol==="https:"){const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.register("sw.js").then(r=>r.update()).catch(()=>{});navigator.serviceWorker.addEventListener("controllerchange",()=>{if(had&&!(M&&!M.done))flash("網站已更新到最新版本")})}}catch(e){}
}

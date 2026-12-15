'use strict';
const $=id=>document.getElementById(id),icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>',esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key='ziguan.draw.2027.v1',panel=$('panel'),content=$('content');
const initial=()=>({list:[],logs:[],prize:'新春好禮',count:1,mask:true});
let data=initial(),busy=false,sound=false,ctx,timer;
try{const saved=JSON.parse(sessionStorage.getItem(key));if(saved?.list&&saved?.logs)data=saved}catch{}
function notice(msg){clearTimeout(timer);$('toast').textContent=msg;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,4200)}
function save(){try{sessionStorage.setItem(key,JSON.stringify(data))}catch{try{sessionStorage.removeItem(key)}catch{}notice('此分頁無法暫存名單，請勿重新整理，並記得匯出紀錄。')}render()}
function remaining(){
 const drawn=new Set(data.logs.flatMap(r=>r.ids));
 return data.list.map((_,i)=>i).filter(i=>!drawn.has(i));
}
function render(){
 const n=data.list.length,left=remaining().length;
 $('current').innerHTML='<span>'+esc(data.prize)+'</span> · 抽出 '+data.count+' 名 '+icon('edit');
 $('go').innerHTML=!n?icon('upload')+'匯入名單':!left?icon('history')+'查看得獎紀錄':data.count>left?'調整抽獎名額':icon('prize')+'開始抽獎';
 $('state').textContent=n?'剩餘 '+left+' 名可抽　｜　已抽出 '+(n-left)+' 名':'支援 Excel、CSV 或直接貼上名單';
}
function modal(title,html,buttons){
 $('heading').textContent=title;content.innerHTML=html;$('actions').replaceChildren();$('error').textContent='';
 for(const [label,fn,cls=''] of buttons){
  const b=document.createElement('button');b.className=cls;b.textContent=label;b.onclick=fn;$('actions').append(b)
 }
 if(!panel.open)panel.showModal();content.scrollTop=0; fitSheet();
}
const close=()=>panel.close(),err=m=>$('error').textContent=m;
$('close').onclick=close;panel.onclose=()=>{content.replaceChildren();$('actions').replaceChildren()};
function showName(i){
 let s=data.list[i];if(!data.mask)return s;
 let a=Array.from(s);return a.length<2?'＊':a.length===2?a[0]+'○':a.length<6?a[0]+'○'.repeat(a.length-2)+a.at(-1):a.slice(0,2).join('')+'＊＊＊'+a.slice(-2).join('');
}
function loadNames(){
 const active=data.list.length>0;
 modal('匯入名單',`<p>名單只在此分頁處理，不會上傳。匯入 Excel 時會讀取第一張工作表。</p>
 <input type="file" id="file" accept=".xlsx,.csv,.txt,.tsv" hidden style="display:none">
 <button class="drop" id="browse">${icon('upload')} ${matchMedia("(max-width:800px), (pointer:coarse)").matches?"從手機選擇檔案":"選擇檔案或拖曳至此"}</button>
 <div class="hint">支援 .xlsx、.csv、.txt、.tsv，最大 10 MB</div>
 <label for="paste">或貼上名單</label><textarea id="paste" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" placeholder="每行一筆，也可直接從 Excel 複製多欄資料"></textarea>
 <div class="hint" id="info">請選擇檔案或貼上文字。</div>`,[[active?'返回':'取消',active?manage:close],['預覽名單',()=>{try{const rows=$('paste').value.trim()?parseText($('paste').value):loaded;if(!rows.length)return err('請先選擇檔案或貼上名單。');preview(rows)}catch(e){err(e.message)}},'primary']]);
 let loaded=[],ticket=0;const input=$('file'),browse=$('browse'),paste=$('paste'),info=$('info');
 async function read(file){
  if(!file)return;
  const seq=++ticket;loaded=[];paste.value='';info.textContent='讀取中…';err('');
  try{const r=await readRoster(file);if(seq!==ticket||!info.isConnected)return;loaded=r;info.textContent=file.name+' · '+r.length+' 列';if(!r.length)err('檔案內沒有可用的名單。')}
  catch(e){if(seq===ticket&&info.isConnected){err(e.message);info.textContent='請重新選擇檔案。'}}
 }
 browse.onclick=()=>input.click();input.onchange=()=>read(input.files[0]);
 browse.ondragover=e=>e.preventDefault();browse.ondrop=e=>{e.preventDefault();read(e.dataTransfer.files[0])};
 paste.oninput=()=>{++ticket;loaded=[];input.value='';info.textContent=paste.value.trim()?'已改用貼上的內容':'請選擇檔案或貼上文字。'}
}
function preview(rows){
 const first=rows[0],pattern=/^(姓名|名字|會員姓名|收件人|訂購人|顧客姓名|客戶名稱|參加者|編號|抽獎編號|訂單編號|訂單號碼|name|id|number|order id|電話|手機|暱稱)$/i;
 const found=first.findIndex(s=>pattern.test(s||'')),width=rows.reduce((m,r)=>Math.max(m,r.length),1);
 if(width>256||rows.length>50001)return err('名單上限為 50,000 筆、256 欄，請縮減資料後匯入。');
 let list=[];
 function submit(){
  if(!list.length||list.length>50000||list.some(x=>x.length>120))return err('請確認名單有 1 至 50,000 筆，每筆最多 120 字。');
  const replace=()=>{data.list=list;data.logs=[];save();close();notice('已匯入 '+list.length+' 筆名單')};
  if(data.list.length)modal('取代原名單？','<p>將匯入 '+list.length+' 筆新資料，原名單和得獎紀錄會一併清除。請先匯出需要保留的紀錄。</p>',[['取消',close],...(data.logs.length?[['先匯出紀錄',download]]:[]),['確認取代',replace,'primary']]);else replace();
 }
 modal('預覽名單',`<label for="column">選擇抽獎欄位</label><select id="column"></select>
 <label><input type="checkbox" id="headerRow" ${found>=0?'checked':''}>第一列是欄位名稱</label>
 <label><input type="checkbox" id="unique">合併完全相同的資料</label>
 <p>每筆資料代表一次抽獎機會。若同名者是不同人，請使用唯一編號或保留重複列。</p>
 <div id="summary"></div><div id="sample"></div>`,[['重新選擇',loadNames],['確認匯入',submit,'primary']]);
 const col=$('column');
 for(let i=0;i<width;i++){const o=new Option('第 '+(i+1)+' 欄　'+(first[i]||'').slice(0,24),i);col.add(o)}
 col.value=String(Math.max(found,0));
 function update(){
  const src=rows.slice($('headerRow').checked?1:0).map(r=>(r[col.value]||'').trim()).filter(Boolean);
  const set=new Set(src);list=$('unique').checked?[...set]:src;
  $('summary').textContent='將匯入 '+list.length+' 筆 · 原始資料重複 '+(src.length-set.size)+' 筆';
  $('sample').innerHTML=list.slice(0,5).map((s,i)=>'<div class="row"><small>第 '+(i+1)+' 筆</small>'+esc(s)+'</div>').join('');err('');
 }
 col.onchange=$('headerRow').onchange=$('unique').onchange=update;update();
}
function manage(){
 if(!data.list.length)return loadNames();
 modal('名單管理','<p>共 '+data.list.length+' 筆，剩餘 '+remaining().length+' 筆可抽。關閉分頁前請先匯出得獎紀錄。</p><input id="find" aria-label="搜尋名單" placeholder="搜尋姓名或編號"><div id="list"></div><button class="line" id="more">顯示更多</button>',[['清除資料',clearAll,'danger'],['更換名單',loadNames],['完成',close,'primary']]);
 const used=new Set(data.logs.flatMap(r=>r.ids));let limit=60;
 function filter(){
  const q=$('find').value.trim().toLowerCase(),ids=data.list.map((_,i)=>i).filter(i=>data.list[i].toLowerCase().includes(q));
  $('list').innerHTML=ids.slice(0,limit).map(i=>'<div class="row"><span>'+esc(data.list[i])+'</span><small>'+(used.has(i)?'已中獎':'待抽')+'</small></div>').join('')||'<p>找不到相符資料。</p>';
  $('more').style.display=ids.length>limit?'inline-flex':'none';
 }
 $('find').oninput=()=>{limit=60;filter()};$('more').onclick=()=>{limit+=60;filter()};filter();
}
function clearAll(){modal('清除本次活動資料？','<p>此分頁的名單和開獎紀錄都會清除，清除後無法復原。</p>',[['取消',manage],...(data.logs.length?[['先匯出紀錄',download]]:[]),['確認清除',()=>{data=initial();save();close()},'primary']])}
function prize(){
 modal('獎項設定',`<label for="title">本輪獎項名稱</label><input id="title" maxlength="30" value="${esc(data.prize)}">
 <label for="count">本輪抽出名額</label><input type="number" inputmode="numeric" id="count" min="1" max="500" step="1" value="${data.count}">
 <div class="hint">${data.list.length?'剩餘 '+remaining().length+' 筆可抽。':''}每輪最多 500 名，已抽中的資料列會自動排除。</div>
 <label><input id="mask" type="checkbox" ${data.mask?'checked':''}>開獎與紀錄畫面遮蔽部分姓名或編號</label>
 <p>例如「王○明」。匯出的 CSV 會保留完整資料。</p>`,[['取消',close],['儲存設定',()=>{
  const p=$('title').value.trim(),n=Number($('count').value);
  if(!p)return err('請輸入獎項名稱。');if(!Number.isInteger(n)||n<1||n>500)return err('名額必須是 1 至 500 的整數。');
  if(data.list.length&&n>remaining().length)return err('名額超出剩餘可抽筆數。');
  data.prize=p;data.count=n;data.mask=$('mask').checked;save();close()
 },'primary']])
}
function download(){
 const rows=[['輪次','時間（台灣）','獎項','名單序號','得獎者']];
 data.logs.forEach((r,j)=>r.ids.forEach(i=>rows.push([j+1,r.time,r.prize,i+1,data.list[i]])));
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([csvText(rows)],{type:'text/csv;charset=utf-8;'}));a.href=url;a.download='新春抽獎_得獎紀錄.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function records(){
 if(!data.logs.length)return modal('得獎紀錄','<p>尚未開獎。每輪結果會保留在此分頁，活動結束前請匯出紀錄。</p>',[['關閉',close,'primary']]);
 modal('得獎紀錄','<p>共 '+data.logs.length+' 輪，已抽出 '+(data.list.length-remaining().length)+' 名。匯出檔案含完整資料，請妥善保管。</p>'+data.logs.map((r,j)=>'<div class="row"><strong>第 '+(j+1)+' 輪 · '+esc(r.prize)+'</strong><small>'+esc(r.time)+'</small></div><div class="hint">'+r.ids.map(i=>esc(showName(i))+'（序號 '+(i+1)+'）').join('、')+'</div>').reverse().join(''),[['關閉',close],['匯出 CSV',download,'primary']]);
}
function tone(freq,delay,duration=.24){
 if(!sound)return;
 try{ctx??=new AudioContext();ctx.resume();const t=ctx.currentTime+delay,osc=ctx.createOscillator(),g=ctx.createGain();osc.frequency.value=freq;osc.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.12,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+duration);osc.start(t);osc.stop(t+duration+.03)}catch{}
}
function draw(){
 if(busy)return;
 const pool=remaining();if(!data.list.length)return loadNames();if(!pool.length)return records();if(pool.length<data.count)return prize();
 const r={ids:pick(pool,data.count),prize:data.prize,time:new Date().toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false})};
 busy=true;data.logs.push(r);save();$('scene').inert=true;$('scene').classList.add('drawing');$('go').textContent='開獎中…';
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!reduce)for(let k=0;k<9;k++)tone(390+42*k,k*.145,.14);
 setTimeout(()=>$('scene').classList.add('done'),reduce?0:1280);
 setTimeout(()=>{
  busy=false;$('scene').inert=false;$('scene').classList.remove('drawing','done');render();
  modal('恭喜中獎', '<p class="won">'+esc(r.prize)+' · '+r.ids.length+' 名</p>'+r.ids.map(i=>'<div class="winner">'+esc(showName(i))+'<div class="hint">名單序號 '+(i+1)+'</div></div>').join(''),[['得獎紀錄',records],...(remaining().length?[['下一輪設定',prize]]:[]),['完成',close,'primary']]);
  [523,659,784,1046].forEach((v,i)=>tone(v,i*.11,.6));
  if(!reduce)for(let i=0;i<46;i++){const piece=document.createElement('i');piece.style.cssText='position:absolute;pointer-events:none;top:-14px;width:7px;height:12px;left:'+Math.random()*100+'%;background:'+['#ffb625','#ee4328','#ffe286'][i%3];panel.append(piece);piece.animate([{transform:'rotate(0)'},{transform:'translateY(90vh) rotate(520deg)',opacity:.25}],{duration:1000+Math.random()*1400,delay:Math.random()*350}).onfinish=()=>piece.remove()}
 },reduce?40:1730)
}
$('names').onclick=manage;$('prizes').onclick=$('current').onclick=prize;$('records').onclick=records;$('go').onclick=draw;
$('sound').onclick=()=>{sound=!sound;$('sound').innerHTML=icon(sound?'volume':'mute');$('sound').title=sound?'關閉音效':'開啟音效';$('sound').setAttribute('aria-label',$('sound').title);tone(660,0)};
if(!document.fullscreenEnabled)$('full').style.display='none';
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notice('此瀏覽器目前無法進入全螢幕。')}};
document.addEventListener('fullscreenchange',()=>{const label=document.fullscreenElement?'離開全螢幕':'全螢幕';$('full').title=label;$('full').setAttribute('aria-label',label)});
render();

// Keep the action row inside the visible area when a mobile keyboard opens.
function fitSheet(){
 const v=window.visualViewport;
 if(!v||!panel.open)return;
 panel.style.setProperty('--visible',v.height+'px');
 panel.style.setProperty('--lift',Math.max(0,window.innerHeight-v.height-v.offsetTop)+'px');
 const focus=document.activeElement;
 if(content.contains(focus)&&focus.matches('input,textarea,select')){
   requestAnimationFrame(()=>{
     if(!focus.isConnected)return;
     const f=focus.getBoundingClientRect(),c=content.getBoundingClientRect();
     if(f.top<c.top+6)content.scrollTop+=f.top-c.top-8;
     else if(f.bottom>c.bottom-6)content.scrollTop+=f.bottom-c.bottom+8;
   });
 }
}
window.visualViewport?.addEventListener('resize',fitSheet);
window.visualViewport?.addEventListener('scroll',fitSheet);
panel.addEventListener('focusin',fitSheet);

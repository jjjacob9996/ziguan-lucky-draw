'use strict';
function parseText(value){
  let src=value.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
  if(!src)return [];
  const line=src.split('\n')[0],sep=line.includes('\t')?'\t':line.includes(',')?',':line.includes(';')?';':'\t';
  const rows=[];let cell='',row=[],quoted=false;
  for(let i=0;i<=src.length;i++){
    let c=src[i]??'\n';
    if(c==='"'&&quoted&&src[i+1]==='"'){cell+='"';i++}
    else if(c==='"'&&(quoted||!cell))quoted=!quoted;
    else if(!quoted&&(c===sep||c==='\n')){
      row.push(cell.trim());cell='';
      if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}
    }else cell+=c;
  }
  if(quoted)throw Error('引號未成對，請檢查名單。');
  return rows;
}
async function workbook(buf){
  if(!window.DecompressionStream)throw Error('瀏覽器無法解壓縮 Excel，請改用 CSV 或貼上名單。');
  const dv=new DataView(buf),u16=i=>dv.getUint16(i,true),u32=i=>dv.getUint32(i,true),decode=b=>new TextDecoder().decode(b);
  let tail=buf.byteLength-22;
  while(tail>=0&&u32(tail)!==0x06054b50)tail--;
  if(tail<0)throw Error('請使用未加密的 .xlsx 檔案。');
  let pos=u32(tail+16),files=new Map(),budget=40000000;
  for(let j=0;j<u16(tail+10);j++){
    if(u32(pos)!==0x02014b50)throw Error('Excel 壓縮檔格式有誤。');
    const len=u16(pos+28),path=decode(buf.slice(pos+46,pos+46+len));
    files.set(path,{method:u16(pos+10),bytes:u32(pos+20),at:u32(pos+42)});
    pos+=46+len+u16(pos+30)+u16(pos+32);
  }
  async function xml(path){
    const meta=files.get(path);if(!meta)throw Error('找不到工作表，請另存 CSV 再匯入。');
    const {method,bytes,at}=meta,start=at+30+u16(at+26)+u16(at+28);
    if(![0,8].includes(method))throw Error('不支援此壓縮格式，請改用 CSV。');
    let stream=new Blob([buf.slice(start,start+bytes)]).stream();
    if(method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
    const rd=stream.getReader(),chunks=[];
    while(true){const {done,value}=await rd.read();if(done)break;
      budget-=value.byteLength;if(budget<0){rd.cancel();throw Error('工作表過大，請只保留要匯入的欄位。')}chunks.push(value)}
    const document=new DOMParser().parseFromString(await new Blob(chunks).text(),'application/xml');
    if(document.querySelector('parsererror'))throw Error('無法讀取工作表，請改用 CSV。');
    return document;
  }
  const nodes=(el,tag)=>Array.from(el.getElementsByTagNameNS('*',tag)),str=el=>nodes(el,'t').map(t=>t.textContent).join('');
  const shared=files.has('xl/sharedStrings.xml')?nodes(await xml('xl/sharedStrings.xml'),'si').map(str):[];
  const sheet=nodes(await xml('xl/workbook.xml'),'sheet')[0];
  const relationship=nodes(await xml('xl/_rels/workbook.xml.rels'),'Relationship').find(r=>r.getAttribute('Id')===sheet?.getAttribute('r:id'));
  const target=relationship?.getAttribute('Target')||'worksheets/sheet1.xml';
  const page=await xml(target.startsWith('/')?target.slice(1):'xl/'+target);
  return nodes(page,'row').map(row=>{
    const values=[];
    for(const c of nodes(row,'c')){
      const ref=(c.getAttribute('r')||'').match(/^[A-Z]+/)?.[0];
      let col=ref?[...ref].reduce((a,b)=>26*a+b.charCodeAt(0)-64,0)-1:values.length;
      if(col<0||col>=256)continue;
      const t=c.getAttribute('t'),raw=nodes(c,'v')[0]?.textContent||'';
      values[col]=String(t==='s'?shared[Number(raw)]??'':t==='inlineStr'?str(c):raw).trim();
    }
    return values;
  }).filter(row=>row.some(Boolean));
}
async function readRoster(file){
  if(file.size>10000000)throw Error('檔案大小上限 10 MB。');
  const bytes=await file.arrayBuffer();
  if(/\.xlsx$/i.test(file.name))return workbook(bytes);
  if(!/\.(csv|txt|tsv)$/i.test(file.name))throw Error('請選擇 XLSX、CSV、TSV 或 TXT 檔案。');
  let s;try{s=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{s=new TextDecoder('big5').decode(bytes)}
  return parseText(s);
}
function pick(pool,n){
  const a=pool.slice(),b=new Uint32Array(1),out=[];
  if(!Number.isInteger(n)||n<1||n>a.length)throw Error('請先確認抽出名額。');
  while(out.length<n){
    let v;const limit=Math.floor(4294967296/a.length)*a.length;
    do{v=crypto.getRandomValues(b)[0]}while(v>=limit);
    const i=v%a.length;out.push(a[i]);a[i]=a[a.length-1];a.pop();
  }return out;
}
function csvText(rows){
  return '\uFEFF'+rows.map(row=>row.map(val=>{
    let s=String(val);if(/^[=+@\-\t\r]/.test(s))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  }).join(',')).join('\r\n');
}

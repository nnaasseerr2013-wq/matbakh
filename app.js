
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CATS={sweet:'حلويات',lunch:'مأكولات',drink:'عصيرات',other:'أخرى'};
const svg=(bg,body)=>`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="${bg}"/><g stroke="#5a2a3f" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const ICONS={
 sweet:svg('#fbe0e8','<path d="M20 48L62 32L80 48V72H20Z" fill="#f6c977"/><path d="M20 48L62 32L80 48Z" fill="#fff4f6"/><path d="M20 58H80V64H20Z" fill="#e7789a"/><path d="M20 48H80q-4 9-10 2q-5 9-10 0q-5 9-10 0q-5 9-10 0q-5 9-10 0q-6 7-10-2Z" fill="#e7789a"/><circle cx="60" cy="28" r="7" fill="#c63d5c"/><path d="M60 21q2-8 9-9" fill="none"/>'),
 lunch:svg('#fdebd0','<path d="M24 50H76V68q0 10-12 10H36q-12 0-12-10Z" fill="#d9664f"/><path d="M24 56H15M76 56h9" fill="none"/><rect x="20" y="43" width="60" height="9" rx="4" fill="#f0b44c"/><circle cx="50" cy="39" r="5" fill="#5a2a3f"/><path d="M38 33q-6-6 0-12t0-10M62 33q-6-6 0-12t0-10" fill="none"/>'),
 drink:svg('#dcf0e4','<path d="M30 34H68L62 80H36Z" fill="#fff"/><path d="M33 46H65L61 77H37Z" fill="#f59b3d" stroke="none"/><path d="M52 62L66 14h10" fill="none" stroke="#3f9a7a" stroke-width="4"/><circle cx="31" cy="34" r="13" fill="#ffc94d"/><path d="M31 23v22M20 34h22M23 26l16 16M39 26L23 42" stroke="#fff" stroke-width="2"/><circle cx="45" cy="60" r="3" fill="#fff" stroke="none"/><circle cx="53" cy="70" r="2" fill="#fff" stroke="none"/>'),
 other:svg('#e9e1f4','<path d="M32 34H68q8 6 8 16V70q0 10-10 10H34q-10 0-10-10V50q0-10 8-16Z" fill="#a98bd0"/><rect x="30" y="23" width="40" height="11" rx="4" fill="#e7789a"/><rect x="34" y="50" width="32" height="18" rx="5" fill="#fff"/><path d="M50 65c-12-7-6-15 0-9c6-6 12 2 0 9Z" fill="#c63d5c"/>')};
const SAMPLES=[
 {id:'s1',cat:'sweet',name:'مهلبية بالهيل',ing:'لتر حليب\nنصف كوب سكر\nخمس ملاعق نشا\nرشة هيل',steps:'أذيبي النشا في قليل من الحليب البارد\nسخني باقي الحليب مع السكر\nأضيفي النشا وحركي حتى يثقل\nصبيها في الأكواب وبرديها',sample:true},
 {id:'s2',cat:'lunch',name:'أرز بالدجاج',ing:'دجاجة مقطعة\nثلاثة أكواب أرز\nبصلتان\nبهارات',steps:'حمري البصل ثم الدجاج\nأضيفي البهارات والماء واتركيه ينضج\nأضيفي الأرز وغطي على نار هادئة',sample:true}];
let recipes=[],filter='',current=null,editing=null,ready=false,offline=false;
const cloud=!!window.API_URL;
let code='';try{code=localStorage.getItem('code')||''}catch{}
let role=cloud?'view':'owner',who='',pending=[];try{if(cloud){role=localStorage.getItem('role')||'view';who=localStorage.getItem('who')||''}}catch{}
const idb=new Promise((ok,no)=>{const q=indexedDB.open('daftar',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const kv=async(mode,fn)=>{const d=await idb;return new Promise((ok,no)=>{const t=d.transaction('kv',mode),r=fn(t.objectStore('kv'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})};
const get=k=>kv('readonly',s=>s.get(k)),put=(k,v)=>kv('readwrite',s=>s.put(v,k));
async function api(action,data={}){
  const res=await fetch(window.API_URL,{method:'POST',body:JSON.stringify({code,action,...data})});
  const j=await res.json();if(!j.ok)throw new Error(j.error);return j;
}
const all=()=>recipes.length?recipes:SAMPLES;
const pic=r=>`<div class="pic">${r.thumb?`<img src="${esc(r.thumb)}" alt="${esc(r.name)}">`:ICONS[r.cat]||ICONS.other}</div>`;
const norm=s=>s.replace(/[\u064B-\u0652]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').toLowerCase();

function drawCats(){
  $('cats').innerHTML=Object.entries(CATS).map(([k,v])=>`<button class="cat" data-k="${k}" aria-pressed="${filter===k}">${ICONS[k]}${v}</button>`).join('');
}
$('cats').onclick=e=>{const b=e.target.closest('.cat');if(!b)return;filter=filter===b.dataset.k?'':b.dataset.k;drawCats();drawList()};
let mode='pics';try{mode=localStorage.getItem('mode')||'pics'}catch{}
function setMode(m){mode=m;try{localStorage.setItem('mode',m)}catch{}$('home').classList.toggle('names',m==='names');document.querySelectorAll('.modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m))}
document.querySelector('.modes').onclick=e=>{const b=e.target.closest('button');if(b)setMode(b.dataset.m)};
setMode(mode);
function drawList(){
  if(!ready)return;
  const q=norm($('q').value.trim());
  const L=all().filter(r=>(!filter||r.cat===filter)&&(!q||norm(r.name+' '+r.ing).includes(q))).sort((a,b)=>(b.at||0)-(a.at||0));
  $('list').innerHTML=L.length?L.map(r=>`<button class="item" data-id="${esc(r.id)}">${pic(r)}<b>${esc(r.name)}</b><small>${CATS[r.cat]||''}${r.sample?' (مثال)':''}</small></button>`).join(''):'<div class="empty">لا توجد طبخة بهذا الاسم أو في هذا التصنيف بعد.</div>';
  $('status').textContent=offline?'لا يوجد اتصال: تعرضين آخر نسخة محفوظة.':!cloud?'وضع التجربة: الحفظ على هذا الجهاز فقط.':recipes.length?'':'هذه أمثلة للتوضيح، وتختفي بعد إضافة أول طبخة.';
}
function drawSug(){
  const q=norm($('q').value.trim());
  const L=q?all().filter(r=>norm(r.name).includes(q)).sort((a,b)=>norm(b.name).startsWith(q)-norm(a.name).startsWith(q)||a.name.localeCompare(b.name,'ar')).slice(0,8):[];
  $('sug').innerHTML=L.map(r=>`<button type="button" data-id="${esc(r.id)}"><span>${esc(r.name)}</span><small>${CATS[r.cat]||''}</small></button>`).join('');
  $('sug').hidden=!L.length;
}
$('q').oninput=()=>{drawList();drawSug()};
$('q').onfocus=drawSug;
$('sug').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('sug').hidden=true;open_(b.dataset.id)};
document.addEventListener('click',e=>{if(!e.target.closest('.find'))$('sug').hidden=true});
function show(id){['lock','home','view','edit','admin'].forEach(x=>$(x).hidden=x!==id);scrollTo(0,0)}
const lines=s=>s.split('\n').map(x=>x.trim()).filter(Boolean);
const isHead=x=>x.endsWith(':');
const ids=r=>(r.photoId||'').split(',').filter(Boolean);
const block=(t,list,ordered)=>{if(!list.length)return '';let n=0;return `<div class="sec"><h3>${t}</h3><ul>${list.map(x=>isHead(x)?`<li class="sub">${esc(x)}</li>`:ordered?`<li class="step"><i>${++n}</i><span>${esc(x)}</span></li>`:`<li><label><input type="checkbox"><span>${esc(x)}</span></label></li>`).join('')}</ul></div>`};
const textBlock=(t,list,ordered)=>{if(!list.length)return '';let n=0;return `\n\n${t}:\n`+list.map(x=>isHead(x)?x:(ordered?(++n)+'. ':'• ')+x).join('\n')};
const shareText=r=>`🌸 ${r.name}${textBlock('المكونات',lines(r.ing))}${textBlock('الطريقة',lines(r.steps),true)}\n\nمن دفتر مطبخ أم وسام`;

function open_(id){
  current=all().find(r=>r.id===id);if(!current)return show('home');const r=current;
  $('view').innerHTML=`<div class="bar"><button class="btn" data-a="back">رجوع</button></div>${pic(r)}<div class="strip" id="strip"></div><h2>${esc(r.name)}</h2>
  ${block('المكونات',lines(r.ing))}
  ${block('الطريقة',lines(r.steps),true)}
  <div class="bar share"><a class="btn main" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(shareText(r))}">شاركي في واتساب</a><button class="btn" data-a="copy">انسخي الوصفة</button><button class="btn" data-a="pdf">خطاب PDF أنيق</button></div><p class="note" id="pmsg" role="status"></p>
  ${r.sample?'':'<div class="bar"><button class="btn" data-a="edit">تعديل</button><button class="btn" data-a="del">حذف</button></div>'}`;
  show('view');if(r.photoId)gallery(r);
}
async function getPhoto(id){let u=await get('p:'+id);if(!u){u=(await api('photo',{id})).data;await put('p:'+id,u)}return u}
async function gallery(r){
  const list=ids(r);
  for(let i=0;i<list.length;i++){
    let u;try{u=await getPhoto(list[i])}catch{continue}
    if(current!==r)return;
    const main=$('view').querySelector('.pic img');
    if(i===0&&main)main.src=u;
    if(list.length>1){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','صورة '+(i+1));b.innerHTML='<img alt="">';b.firstChild.src=u;b.onclick=()=>{const m=$('view').querySelector('.pic img');if(m)m.src=u};$('strip').append(b)}
  }
}
$('list').onclick=e=>{const b=e.target.closest('.item');if(b)open_(b.dataset.id)};
$('view').onclick=async e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,r=current;
  if(a==='back'){drawList();show('home')}
  if(a==='edit')openForm(r);
  if(a==='copy'){try{await navigator.clipboard.writeText(shareText(r));b.textContent='تم النسخ'}catch{b.textContent='تعذر النسخ، استخدمي واتساب'}}
  if(a==='pdf'){b.disabled=true;$('pmsg').textContent='جارٍ تجهيز الخطاب…';try{$('pmsg').textContent=await sendPdf(r)}catch{$('pmsg').textContent='تعذر تجهيز الملف، حاولي مرة أخرى.'}b.disabled=false}
  if(a==='del'){
    if(!b.dataset.sure){b.dataset.sure=1;b.textContent='اضغطي مرة أخرى لتأكيد الحذف';return}
    try{if(cloud)await api('delete',{id:r.id});await keep(recipes.filter(x=>x.id!==r.id));await sync();show('home')}catch{b.textContent='تعذر الحذف، تأكدي من الإنترنت'}
  }
};
/* خطاب PDF: يُرسم على صفحة A4 ثم يُحفظ ملفاً */
const loadImg=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
async function letterPages(r){
  await Promise.all(['700 80px Amiri','400 36px Amiri','400 34px Tajawal'].map(f=>document.fonts.load(f,'أم وسام'))).catch(()=>{});
  const W=1240,H=1754,R=W-130,TW=W-260,pages=[];let c,x,y;
  const page=()=>{c=document.createElement('canvas');c.width=W;c.height=H;x=c.getContext('2d');pages.push(c);
    x.fillStyle='#fffaf8';x.fillRect(0,0,W,H);
    x.strokeStyle='#b98d45';x.lineWidth=4;x.strokeRect(45,45,W-90,H-90);x.lineWidth=1.5;x.strokeRect(60,60,W-120,H-120);
    for(const[px,py]of[[60,60],[W-60,60],[60,H-60],[W-60,H-60]]){x.fillStyle='#c25b7a';x.beginPath();x.arc(px,py,15,0,7);x.fill()}
    x.direction='rtl';x.textBaseline='alphabetic';y=140};
  const room=h=>{if(y+h>H-110)page()};
  const text=(t,{font='400 34px Tajawal, sans-serif',color='#3d1f2e',lh=56,center=false,indent=0}={})=>{
    x.font=font;const max=TW-indent,out=[];let line='';
    for(let w of t.split(/\s+/)){
      const n=line?line+' '+w:w;
      if(x.measureText(n).width<=max){line=n;continue}
      if(line)out.push(line);
      while(x.measureText(w).width>max){let k=w.length;while(k>1&&x.measureText(w.slice(0,k)).width>max)k--;out.push(w.slice(0,k));w=w.slice(k)}
      line=w;
    }
    if(line)out.push(line);
    for(const l of out){room(lh);x.font=font;x.fillStyle=color;x.textAlign=center?'center':'right';x.fillText(l,center?W/2:R-indent,y+lh*.72);y+=lh}
  };
  const rule=()=>{room(50);x.strokeStyle='#b98d45';x.lineWidth=2;x.beginPath();x.moveTo(W/2-170,y+24);x.lineTo(W/2-22,y+24);x.moveTo(W/2+22,y+24);x.lineTo(W/2+170,y+24);x.stroke();x.fillStyle='#c25b7a';x.save();x.translate(W/2,y+24);x.rotate(Math.PI/4);x.fillRect(-8,-8,16,16);x.restore();y+=50};
  const head=t=>{room(160);y+=14;text(t,{font:'700 48px Amiri, serif',color:'#c25b7a',lh:76})};
  page();
  text('من مطبخ أم وسام',{font:'400 38px Amiri, serif',color:'#b98d45',lh:58,center:true});
  text(r.name,{font:'700 76px Amiri, serif',color:'#6d2e4f',lh:118,center:true});
  rule();
  const photos=[];
  for(const id of ids(r)){try{photos.push(await loadImg(await getPhoto(id)))}catch{}}
  if(!photos.length&&r.thumb)photos.push(await loadImg(r.thumb));
  const draw=(img,max)=>{
    const k=Math.min(TW/img.width,max/img.height),w=img.width*k,h=img.height*k;
    room(h+30);y+=10;x.save();x.beginPath();x.roundRect((W-w)/2,y,w,h,30);x.clip();x.drawImage(img,(W-w)/2,y,w,h);x.restore();
    x.strokeStyle='#b98d45';x.lineWidth=4;x.beginPath();x.roundRect((W-w)/2,y,w,h,30);x.stroke();y+=h+20;
  };
  if(photos[0])draw(photos[0],540);
  const section=(title,list,ordered)=>{
    if(!list.length)return;head(title);let n=0;
    for(const l of list){
      if(isHead(l)){room(130);y+=8;text(l,{font:'700 38px Tajawal, sans-serif',color:'#6d2e4f'});continue}
      if(ordered){room(120);x.font='700 34px Tajawal, sans-serif';x.fillStyle='#6d2e4f';x.textAlign='right';x.fillText((++n)+'.',R,y+40);text(l,{indent:64});y+=8}
      else{room(56);x.fillStyle='#c25b7a';x.beginPath();x.arc(R-10,y+28,7,0,7);x.fill();text(l,{indent:42})}
    }
  };
  section('المكونات',lines(r.ing));
  section('الطريقة',lines(r.steps),true);
  for(const img of photos.slice(1))draw(img,620);
  room(430);y+=20;rule();
  for(const l of['أهديكم هذه الوصفة من مطبخي بكل محبة،','وأتمنى أن تسعد قلوبكم وتزيّن مائدتكم.','وبالهناء والعافية.'])text(l,{font:'400 40px Amiri, serif',lh:68,center:true});
  y+=10;text('مع محبتي، أم وسام',{font:'700 46px Amiri, serif',color:'#6d2e4f',lh:76,center:true});
  return pages;
}
function makePdf(pages){
  const enc=new TextEncoder(),parts=[],off=[];let len=0;
  const push=v=>{const b=typeof v==='string'?enc.encode(v):v;parts.push(b);len+=b.length};
  const obj=(n,dict,stream)=>{off[n]=len;push(`${n} 0 obj\n${dict}\n`);if(stream){push('stream\n');push(stream);push('\nendstream\n')}push('endobj\n')};
  push('%PDF-1.4\n');
  obj(1,'<</Type/Catalog/Pages 2 0 R>>');
  obj(2,`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')}]>>`);
  pages.forEach((c,i)=>{
    const n=3+i*3,jpg=Uint8Array.from(atob(c.toDataURL('image/jpeg',.92).split(',')[1]),ch=>ch.charCodeAt(0)),draw='q 595 0 0 842 0 0 cm /I Do Q';
    obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`);
    obj(n+1,`<</Length ${draw.length}>>`,draw);
    obj(n+2,`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>`,jpg);
  });
  const x=len,size=3+pages.length*3;
  push(`xref\n0 ${size}\n0000000000 65535 f \n`);
  for(let n=1;n<size;n++)push(String(off[n]).padStart(10,'0')+' 00000 n \n');
  push(`trailer\n<</Size ${size}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts,{type:'application/pdf'});
}
async function sendPdf(r){
  const blob=makePdf(await letterPages(r)),filename=(r.name.replace(/[^\p{L}\p{N} ]/gu,'').trim()||'وصفة')+'.pdf';
  if(window.claude?.use){
    const d=await window.claude.use('downloads');if(!d)return 'التنزيل غير متاح هنا.';
    try{await d.save({filename,data:blob});return 'تم حفظ الخطاب.'}catch{return 'لم يتم حفظ الملف.'}
  }
  const file=new File([blob],filename,{type:'application/pdf'});
  if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});return ''}catch(e){if(e.name==='AbortError')return ''}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  return 'تم تنزيل الخطاب.';
}
let kept=[],added=[];
function drawShots(){
  $('shots').innerHTML=[...kept.map(k=>k.src),...added.map(a=>a.src)].map((u,i)=>`<figure><img src="${u||''}" alt="صورة ${i+1}">${i?'':'<figcaption>الغلاف</figcaption>'}<button type="button" data-i="${i}" aria-label="حذف الصورة ${i+1}">×</button></figure>`).join('');
}
$('shots').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;i<kept.length?kept.splice(i,1):added.splice(i-kept.length,1);drawShots()};
let adding=Promise.resolve();
$('photo').onchange=()=>{const files=[...$('photo').files];$('photo').value='';adding=adding.then(async()=>{
  for(const f of files){
    if(kept.length+added.length>=8){$('msg').textContent='الحد ثماني صور للطبخة.';break}
    try{added.push({src:(await shrink(f,1400)).toDataURL('image/jpeg',.82)})}catch{$('msg').textContent='تعذرت قراءة إحدى الصور.'}
  }
  drawShots()})};
async function thumbOf(u){
  const b=await(await fetch(u)).blob();let t='';
  for(const[max,q]of[[420,.7],[360,.6],[280,.5],[200,.4]]){t=(await shrink(b,max)).toDataURL('image/jpeg',q);if(t.length<45000)break}
  return t;
}
function openForm(r){
  editing=r||null;kept=r?ids(r).map((id,i)=>({id,src:i?'':r.thumb})):[];added=[];$('form').reset();$('msg').textContent='';
  $('ftitle').textContent=r?'تعديل الطبخة':'طبخة جديدة';
  $('name').value=r?.name||'';$('cat').value=r?.cat||filter||'sweet';$('ing').value=r?.ing||'';$('steps').value=r?.steps||'';
  drawShots();show('edit');
  const list=kept;list.forEach(async k=>{try{k.src=await getPhoto(k.id);if(kept===list&&editing===r)drawShots()}catch{}});
}
$('cat').innerHTML=Object.entries(CATS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
$('add').onclick=()=>{if(ready)openForm()};
$('cancel').onclick=()=>editing?.pid?pendingPage():show(editing?'view':'home');
function shrink(file,max){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{const k=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c)};i.onerror=no;i.src=u})}
async function keep(list){await put('recipes',list);recipes=list;drawList()}
$('form').onsubmit=async e=>{
  e.preventDefault();$('save').disabled=true;let sent=null;$('msg').textContent='جارٍ الحفظ…';
  try{
    const id=editing?.id||'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    await adding;
    let r={id,name:$('name').value.trim(),cat:$('cat').value,ing:$('ing').value.trim(),steps:$('steps').value.trim(),thumb:editing?.thumb||'',photoId:kept.map(k=>k.id).join(','),at:editing?.at||Date.now()};
    const photos=added.map(a=>a.src),want=kept.length+photos.length;
    if(!want)r.thumb='';
    else if(!kept.length)r.thumb=await thumbOf(photos[0]);
    else if(!r.thumb||ids(editing)[0]!==kept[0].id)r.thumb=await thumbOf(await getPhoto(kept[0].id));
    if(cloud){
      const res=await api('save',{recipe:r,photos});sent=res.pending||null;r=res.pending||res.recipe;
      if(ids(r).length<want)throw new Error('old');
    }else r.photoId=[...ids(r),...photos.map((_,n)=>'l'+Date.now().toString(36)+n)].join(',');
    const fresh=ids(r).slice(kept.length);
    for(let n=0;n<photos.length;n++)await put('p:'+fresh[n],photos[n]);
    if(sent){await sync();pendingPage('أُرسلت إلى أم وسام، وتظهر للجميع بعد اعتمادها.')}
    else{await keep([...recipes.filter(x=>x.id!==id),r]);open_(id)}
  }catch(err){$('msg').textContent=err.message==='old'?'لم تُحفظ الصور: يلزم تحديث Apps Script (نشر إصدار جديد).':'لم يتم الحفظ. تأكدي من الإنترنت وحاولي مرة أخرى.'}
  $('save').disabled=false;
};
function setRole(r,n){role=r;who=n||'';try{localStorage.setItem('role',r);localStorage.setItem('who',who)}catch{}drawTools()}
function drawTools(){
  document.body.className=ready||cloud?'r-'+role:'';
  const n=pending.length;
  $('tools').innerHTML=!cloud?'':role==='owner'?`${n?`<button class="btn main" data-t="pend">بانتظار اعتمادك (${n})</button>`:''}<button class="btn" data-t="acc">الحسابات</button>`:role==='edit'&&n?`<button class="btn" data-t="pend">اقتراحاتك المنتظرة (${n})</button>`:'';
  $('logout').hidden=!cloud;
}
async function sync(){
  const j=await api('list');offline=false;pending=j.pending||[];setRole(j.role||'owner',j.name);await keep(j.recipes);
}
/* الخروج أو إيقاف الحساب: تُمسح النسخة المحفوظة على الجهاز */
async function leave(msg){
  await kv('readwrite',s=>s.clear()).catch(()=>{});
  recipes=[];pending=[];current=null;code='';try{['code','role','who'].forEach(k=>localStorage.removeItem(k))}catch{}
  setRole('view','');$('list').innerHTML='';$('admin').innerHTML='';$('view').innerHTML='';$('code').value='';$('lmsg').textContent=msg||'';show('lock');
}
$('logout').onclick=()=>leave();
$('tools').onclick=e=>{const b=e.target.closest('[data-t]');if(b)b.dataset.t==='acc'?accountsPage():pendingPage()};
const head_=t=>`<div class="bar"><button class="btn" data-x="home">رجوع</button></div><h2>${t}</h2>`;
function pendingPage(msg){
  $('admin').innerHTML=head_(role==='owner'?'بانتظار اعتمادك':'اقتراحاتك المنتظرة')+`<p class="note" role="status">${esc(msg||'')}</p>`+
  (pending.length?pending.map(p=>`<div class="card"><b>${esc(p.name)}</b><br><small>${recipes.some(r=>r.id===p.id)?'تعديل على طبخة':'طبخة جديدة'}${role==='owner'?' من '+esc(p.byName):''}</small><div class="bar"><button class="btn main" data-x="see" data-id="${esc(p.pid)}">عرض</button></div></div>`).join(''):'<div class="empty">لا يوجد شيء بانتظار الاعتماد.</div>');
  show('admin');
}
function seePending(pid){
  const p=pending.find(x=>x.pid===pid);if(!p)return pendingPage();const old=recipes.find(r=>r.id===p.id);
  const body=r=>`<p class="note">${esc(r.name)} — ${CATS[r.cat]||''}</p><div class="strip" data-ph="${esc(r.photoId)}"></div>${block('المكونات',lines(r.ing))}${block('الطريقة',lines(r.steps),true)}`;
  $('admin').innerHTML=`<div class="bar"><button class="btn" data-x="pend">رجوع</button></div><h2>${old?'تعديل مقترح':'طبخة جديدة'}</h2>${role==='owner'?`<p class="note">من ${esc(p.byName)}</p>`:''}${body(p)}
  ${old?`<details class="card"><summary>النسخة الحالية قبل التعديل</summary>${body(old)}</details>`:''}
  <div class="bar">${role==='owner'?`<button class="btn main" data-x="approve" data-id="${esc(pid)}">اعتماد ونشر</button><button class="btn" data-x="reject" data-id="${esc(pid)}">رفض</button>`:`<button class="btn main" data-x="again" data-id="${esc(pid)}">تعديل الاقتراح</button><button class="btn" data-x="reject" data-id="${esc(pid)}">سحب الاقتراح</button>`}</div><p class="note" id="amsg" role="status"></p>`;
  show('admin');
  $('admin').querySelectorAll('[data-ph]').forEach(async box=>{for(const id of box.dataset.ph.split(',').filter(Boolean)){try{const u=await getPhoto(id),i=new Image();i.src=u;i.alt='صورة الطبخة';i.style.cssText='flex:0 0 160px;height:160px;object-fit:cover;border-radius:16px';box.append(i)}catch{}}});
}
let accs=[];
const shareAcc=a=>`https://wa.me/?text=${encodeURIComponent(`دفتر مطبخ أم وسام\n${location.origin+location.pathname}\nكلمة السر: ${a.pass}`)}`;
function drawAccounts(msg){
  $('admin').innerHTML=head_('الحسابات')+`<form class="card" id="accf"><label for="an">الاسم</label><input id="an" required maxlength="40"><label for="ar">الصلاحية</label><select id="ar"><option value="view">مشاهدة فقط</option><option value="edit">إضافة وتعديل باعتمادك</option></select><label for="ap">كلمة السر (اتركيها فارغة لتُنشأ تلقائياً)</label><input id="ap" minlength="6" maxlength="30" autocomplete="off"><div class="bar"><button class="btn main">أنشئي الحساب</button></div></form><p class="note" id="amsg" role="status">${esc(msg||'')}</p>`+
  accs.map(a=>`<div class="card${a.off?' off':''}"><b>${esc(a.name)}</b> ${a.off?'(موقوف)':''}<br>${a.role==='edit'?'إضافة وتعديل باعتمادك':'مشاهدة فقط'}<br>كلمة السر: <span class="pass">${esc(a.pass)}</span><div class="bar">${a.off?'':`<a class="btn main" target="_blank" rel="noopener" href="${shareAcc(a)}">أرسليها بواتساب</a>`}<button class="btn" data-x="role" data-id="${esc(a.id)}">${a.role==='edit'?'اجعليها مشاهدة':'اسمحي بالإضافة'}</button><button class="btn" data-x="off" data-id="${esc(a.id)}">${a.off?'تشغيل':'إيقاف'}</button></div></div>`).join('');
  show('admin');
}
const why=e=>({used:'كلمة السر مستخدمة، اختاري غيرها.',short:'كلمة السر ستة خانات على الأقل.',action:'يلزم تحديث Apps Script (نشر إصدار جديد).'})[e.message]||'تعذر التنفيذ، تأكدي من الإنترنت.';
async function accountsPage(){
  accs=[];drawAccounts('جارٍ التحميل…');
  try{accs=(await api('accounts')).accounts;drawAccounts()}catch(e){drawAccounts(why(e))}
}
$('admin').onsubmit=async e=>{
  e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;$('amsg').textContent='جارٍ الإنشاء…';
  try{accs=(await api('addAccount',{name:$('an').value,role:$('ar').value,pass:$('ap').value})).accounts;drawAccounts('تم إنشاء الحساب.')}catch(err){$('amsg').textContent=why(err);b.disabled=false}
};
$('admin').onclick=async e=>{
  const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x,id=b.dataset.id;
  if(x==='home'){drawList();return show('home')}
  if(x==='pend')return pendingPage();
  if(x==='see')return seePending(id);
  if(x==='again'){const p=pending.find(q=>q.pid===id);return openForm(p)}
  b.disabled=true;
  try{
    if(x==='approve'||x==='reject'){await api(x,{pid:id});await sync();pendingPage(x==='approve'?'تم الاعتماد، وظهرت للجميع.':'تم.')}
    else{const a=accs.find(q=>q.id===id);accs=(await api('setAccount',x==='role'?{id,role:a.role==='edit'?'view':'edit'}:{id,off:!a.off})).accounts;drawAccounts()}
  }catch(err){$('amsg').textContent=why(err);b.disabled=false}
};
$('lockf').onsubmit=async e=>{
  e.preventDefault();code=$('code').value.trim();$('lmsg').textContent='جارٍ الفتح…';
  try{await sync();localStorage.setItem('code',code);show('home')}
  catch(err){$('lmsg').textContent=err.message==='code'?'كلمة السر غير صحيحة.':'تعذر الاتصال، حاولي مرة أخرى.'}
};
drawCats();
(async()=>{
  try{recipes=await get('recipes')||[]}catch{}
  ready=true;drawTools();drawList();
  navigator.storage?.persist?.();
  if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
  if(!cloud)return;
  if(!code)return show('lock');
  const refresh=()=>code&&sync().catch(err=>{if(err.message==='code')return leave('كلمة السر لم تعد صالحة.');offline=true;drawList()});
  refresh();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
})();

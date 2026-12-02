const $=id=>document.getElementById(id), fmt=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`, parse=s=>new Date(s+'T12:00:00');
let selected=fmt(new Date()), month=parse(selected), events=[], holidays={}, workdays={}, user=null, member=false, viewer=false, edit=null, db, auth, sdk, off;
const lunarFmt=new Intl.DateTimeFormat('zh-TW-u-ca-chinese',{timeZone:'Asia/Taipei',month:'numeric',day:'numeric'});
function lunarMonthNames(n){return ['','正','二','三','四','五','六','七','八','九','十','十一','十二'][n]||String(n)}
function lunar(d){let p=lunarFmt.formatToParts(d),m=p.find(x=>x.type==='month')?.value||'',day=Number(p.find(x=>x.type==='day')?.value);let n=Number(m.replace(/\D/g,''));if(!n)n=['正','二','三','四','五','六','七','八','九','十','十一','十二'].indexOf(m.replace(/[月閏]/g,''))+1;return {m:n,day,leap:/閏|bis/i.test(m),label:day===1?(lunarMonthNames(n))+'月':day<=10?'初'+['','一','二','三','四','五','六','七','八','九','十'][day]:(day<20?'十'+(['','一','二','三','四','五','六','七','八','九'][day-10]||''):day===20?'二十':day<30?'廿'+['','一','二','三','四','五','六','七','八','九'][day-20]:'三十')}}
const festivals={'1-1':'春節','1-15':'元宵／上元節','5-5':'端午節','7-15':'中元節','8-15':'中秋節','9-9':'重陽節','10-15':'下元節','12-8':'臘八節'};
const faithDates = {
  "1-1": {
    "title": "彌勒祖師聖誕",
    "note": "三跪九叩，獻5盤"
  },
  "1-15": {
    "title": "元宵節／上元天官大帝聖誕",
    "note": "五叩首"
  },
  "1-26": {
    "title": "白水聖帝（老前人）成道紀念日",
    "note": "三叩首，獻5盤"
  },
  "2-2": {
    "title": "金公祖師成道紀念日",
    "note": "三跪九叩，獻5盤"
  },
  "2-19": {
    "title": "南海古佛聖誕",
    "note": "五叩首"
  },
  "2-23": {
    "title": "中華聖母成道紀念日",
    "note": "三跪九叩，獻5盤"
  },
  "3-15": {
    "title": "春季大典",
    "note": "三跪九叩，獻5盤"
  },
  "3-22": {
    "title": "白水聖帝（老前人）聖誕",
    "note": "三叩首，獻5盤"
  },
  "4-24": {
    "title": "金公祖師聖誕",
    "note": "三跪九叩，獻5盤"
  },
  "5-5": {
    "title": "端午節",
    "note": "五叩首"
  },
  "6-15": {
    "title": "夏季大典",
    "note": "三跪九叩，獻5盤"
  },
  "6-19": {
    "title": "南海古佛得道紀念日",
    "note": "五叩首"
  },
  "6-24": {
    "title": "關聖帝君聖誕",
    "note": "五叩首，獻5盤"
  },
  "7-15": {
    "title": "中元節／中元地官大帝聖誕",
    "note": "五叩首"
  },
  "7-19": {
    "title": "天然古佛聖誕",
    "note": "三跪九叩，獻5盤（依末段清單）"
  },
  "8-15": {
    "title": "天然古佛成道紀念日",
    "note": "三跪九叩，獻5盤（依末段清單）"
  },
  "8-28": {
    "title": "中華聖母聖誕",
    "note": "三跪九叩，獻5盤"
  },
  "9-15": {
    "title": "秋季大典",
    "note": "三跪九叩，獻5盤"
  },
  "9-19": {
    "title": "南海古佛成道紀念日",
    "note": "五叩首，獻5盤"
  },
  "10-23": {
    "title": "不休息菩薩聖誕",
    "note": "三叩首，獻5盤"
  },
  "11-15": {
    "title": "冬季大典",
    "note": "三跪九叩，獻5盤"
  },
  "11-29": {
    "title": "不休息菩薩成道紀念日",
    "note": "三叩首，獻5盤"
  },
  "12-24": {
    "title": "送神",
    "note": "五叩首"
  },
  "10-15": {
    "title": "下元水官大帝聖誕",
    "note": "禮節及獻供未提供"
  }
};
function faithFor(d){const l=lunar(d),a=[];if(!l.leap&&faithDates[l.m+'-'+l.day])a.push(faithDates[l.m+'-'+l.day]);const next=new Date(d);next.setDate(next.getDate()+1);const n=lunar(next);if(l.m===12&&n.m===1&&n.day===1&&!n.leap)a.push({title:'除夕辭歲',note:'三跪九叩'});return a}
function fixed(d){let l=lunar(d),a=[],f=festivals[l.m+'-'+l.day];if(!l.leap&&f&&!['1-15','5-5','7-15'].includes(l.m+'-'+l.day))a.push(f);if(l.day===1||l.day===15)a.push('農曆'+(l.day===1?'初一':'十五'));return a}
function matches(e,s){if(e.date===s)return true;if(s<e.date)return false;if(e.repeat==='year')return e.date.slice(5)===s.slice(5);if(e.repeat==='lunar'){let a=lunar(parse(e.date)),b=lunar(parse(s));return !b.leap&&a.m===b.m&&a.day===b.day}return false}
function el(tag,t,cls){let x=document.createElement(tag);x.textContent=t;if(cls)x.className=cls;return x}
function draw(){const now=parse(fmt(new Date())),ll=lunar(now);$('todayCard').textContent=(now.getMonth()+1)+'月'+now.getDate()+'日';$('lunarCard').textContent='農曆'+(ll.leap?'閏':'')+lunarMonthNames(ll.m)+'月'+(ll.day===1?'初一':ll.label);$('privateHint').hidden=member||viewer;for(let i=0;i<370;i++){let d=new Date(now);d.setDate(d.getDate()+i);let f=faithFor(d),l=lunar(d);if(f.length||l.day===1||l.day===15){$('faithCard').textContent=f[0]?.title||('農曆'+(l.day===1?'初一':'十五'));$('faithDateCard').textContent=(d.getMonth()+1)+'月'+d.getDate()+'日';break}}let y=month.getFullYear(),m=month.getMonth();$('month').textContent=`${y} 年 ${m+1} 月`;$('grid').replaceChildren();for(let w of '日一二三四五六')$('grid').append(el('div',w,'week'));for(let i=0;i<new Date(y,m,1).getDay();i++)$('grid').append(el('div',''));for(let i=1;i<=new Date(y,m+1,0).getDate();i++){let d=new Date(y,m,i,12),s=fmt(d),b=el('button',String(i),'day'+(s===selected?' sel':''));b.type='button';if(s===fmt(new Date()))b.classList.add('isToday');b.append(el('small',lunar(d).label));if(holidays[s]){b.classList.add('offday');if(holidays[s]!=='週末休假')b.append(el('small',holidays[s],'holiday'))}else if(workdays[s]){b.classList.add('workday');b.append(el('small',workdays[s],'worklabel'))}else if([0,6].includes(d.getDay())&&!yearData[y]){b.classList.add('tentative');b.append(el('small','例假（暫估）','holiday'))}for(let f of fixed(d))b.append(el('small',f,'faith'));for(let f of faithFor(d))b.append(el('small',f.title,'faith'));for(let e of events.filter(e=>matches(e,s)).slice(0,3)){let t=el('small',e.title,'event');let hash=[...(e.by||'')].reduce((a,c)=>(a*31+c.codePointAt(0))>>>0,0);t.style.borderLeft='3px solid '+['#4d8271','#9571a3','#b47c45','#557da8','#b66b75'][hash%5];b.append(t)}b.onclick=()=>{selected=s;if(!edit)$('date').value=s;draw()};$('grid').append(b)}$('selected').textContent=selected+' 行程';$('items').replaceChildren();for(let f of [...(holidays[selected]?[holidays[selected]]:[]),...(workdays[selected]?[workdays[selected]]:[]),...fixed(parse(selected))])$('items').append(el('article',f));for(let f of faithFor(parse(selected))){let a=el('article',f.title,'faithDetail');a.append(el('div','發一崇德 · '+f.note,'faith'));$('items').append(a)}for(let e of events.filter(e=>matches(e,selected))){let a=el('article',`${e.time||''} ${e.title} · ${e.category} · ${e.by||''} ${e.note||''}`);let b=el('button','編輯'),c=el('button','刪除');b.onclick=()=>{edit=e.id;for(let k of ['title','date','time','category','repeat','note'])$(k).value=e[k]||'';$('save').textContent='更新行程'};c.onclick=async()=>{if(confirm('刪除整筆行程及其重複日期？'))try{await sdk.deleteDoc(sdk.doc(db,'events',e.id))}catch(err){alert(err.message)}};if(member)a.append(b,c);$('items').append(a)}{const box=$('upcoming');box.replaceChildren();for(let i=0;i<7;i++){const d=parse(fmt(new Date()));d.setDate(d.getDate()+i);const day=fmt(d);const entries=[...faithFor(d).map(f=>f.title+' · '+f.note),...fixed(d),...(holidays[day]?[holidays[day]]:[]),...events.filter(e=>matches(e,day)).map(e=>(e.time||'')+' '+e.title+' '+(e.note||''))];for(const t of entries)box.append(el('article',day+' · '+t))}if(!box.children.length)box.append(el('p','近期沒有登記活動'))}}
function clear(){edit=null;$('form').reset();$('date').value=selected;$('save').textContent='儲存行程'}
$('prev').onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()-1,1);selected=fmt(month);clear();draw();loadYear(month.getFullYear())};$('next').onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()+1,1);selected=fmt(month);clear();draw();loadYear(month.getFullYear())};$('today').onclick=()=>{selected=fmt(new Date());month=parse(selected);clear();draw();loadYear(month.getFullYear())};$('cancel').onclick=clear;clear();
const yearData={}, pending={};
function normalize(rows,y){const out={};for(const r of rows){const raw=String(r.date??r.Date??r['日期']??'').replace(/[-/]/g,'').trim();if(!/^\d{8}$/.test(raw)||Number(raw.slice(0,4))!==y)continue;const d=raw.slice(0,4)+'-'+raw.slice(4,6)+'-'+raw.slice(6);if(fmt(parse(d))!==d)continue;const h=String(r.isholiday??r.isHoliday??r['是否放假']??'').trim().toLowerCase();if(!['0','2','true','false','是','否','yes','no'].includes(h))continue;out[d]={off:['2','true','是','yes'].includes(h),label:[r.name,r.description,r['說明'],r['備註']].filter(Boolean).map(String).filter((v,i,a)=>a.indexOf(v)===i).join('／')};}const expected=(Date.UTC(y+1,0,1)-Date.UTC(y,0,1))/86400000;if(Object.keys(out).length!==expected)throw Error('年度資料不完整');return out}
function applyYear(y,data,source,stamp){for(const k of Object.keys(holidays))if(k.startsWith(y+'-'))delete holidays[k];for(const k of Object.keys(workdays))if(k.startsWith(y+'-'))delete workdays[k];yearData[y]={data,source,stamp};for(const [d,v] of Object.entries(data)){if(v.off)holidays[d]=v.label||([0,6].includes(parse(d).getDay())?'週末休假':'政府休假');else if([0,6].includes(parse(d).getDay())||/補行上班|補班|調整上班/.test(v.label))workdays[d]=v.label||'上班日';}draw();statusYear()}
function statusYear(msg=''){const y=month.getFullYear(),v=yearData[y];$('holidayStatus').textContent=v?`${y} 年政府辦公日曆｜${v.source}｜${new Date(v.stamp).toLocaleString('zh-TW')} ${msg}`:`${y} 年尚未取得完整政府公告；週末僅暫估，國定假日及補假未確認。 ${msg}`}
async function loadYear(y,force=false){if(!yearData[y])try{const c=JSON.parse(localStorage.getItem('familyGovV13:'+y)||'null');if(c){const rows=Object.entries(c.data).map(([date,v])=>({date,isHoliday:v.off,description:v.label}));applyYear(y,normalize(rows,y),'本機快取（'+c.source+'）',c.stamp)}}catch{}statusYear();if(pending[y])return;if(!force&&yearData[y]&&Date.now()-yearData[y].stamp<86400000)return;pending[y]=true;try{let data,source;for(const url of [`https://cdn.jsdelivr.net/gh/ruyut/TaiwanCalendar/data/${y}.json`,`https://raw.githubusercontent.com/ruyut/TaiwanCalendar/master/data/${y}.json`]){try{const r=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error();data=normalize(await r.json(),y);source='政府開放資料（TaiwanCalendar 轉載）';break}catch{}}if(!data)throw Error();const stamp=Date.now();applyYear(y,data,source,stamp);try{localStorage.setItem('familyGovV13:'+y,JSON.stringify({data,source,stamp}))}catch{}}catch{if(month.getFullYear()===y)statusYear('自動更新未成功，可重試或匯入官方 CSV。')}finally{delete pending[y]}}
function csv(t){let rows=[],row=[],v='',quoted=false;for(let i=0;i<t.length;i++){const c=t[i];if(c==='"'){if(quoted&&t[i+1]==='"'){v+='"';i++}else quoted=!quoted}else if(!quoted&&(c===','||c==='\n'||c==='\r')){row.push(v);v='';if(c!==','){if(c==='\r'&&t[i+1]==='\n')i++;rows.push(row);row=[]}}else v+=c}if(v||row.length){row.push(v);rows.push(row)}const keys=rows.shift().map(k=>k.replace(/^\uFEFF/,'').trim());return rows.map(r=>Object.fromEntries(keys.map((k,i)=>[k,r[i]||''])))}
$('csv').onchange=async e=>{try{const rows=csv(await e.target.files[0].text()),years=[...new Set(rows.map(r=>Number(String(r.date??r.Date??r['日期']??'').slice(0,4))).filter(y=>y>1900&&y<2200))];let n=0;for(const y of years){try{const data=normalize(rows,y),stamp=Date.now(),source='手動匯入 CSV';applyYear(y,data,source,stamp);localStorage.setItem('familyGovV13:'+y,JSON.stringify({data,source,stamp}));n++}catch{}}if(!n)throw Error('無完整年度，請使用 UTF-8 官方全年 CSV');statusYear('已匯入 '+n+' 個年度。')}catch(err){$('holidayStatus').textContent=err.message}};
$('refreshHolidays').onclick=()=>loadYear(month.getFullYear(),true);draw();loadYear(month.getFullYear());loadYear(month.getFullYear()+1);window.addEventListener('focus',()=>loadYear(month.getFullYear()));
try{const base='https://www.gstatic.com/firebasejs/13.4.0/';let [a,b,c]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);sdk=c;let app=a.initializeApp({apiKey:'AIzaSyA-b-Bty24ubR4tUVjVXgdTo3vcc5lgS-Q',authDomain:'family-calendar-2f028.firebaseapp.com',projectId:'family-calendar-2f028',storageBucket:'family-calendar-2f028.firebasestorage.app',messagingSenderId:'296761425982',appId:'1:296761425982:web:f1eb11a4d4c91187c7d16f'});auth=b.getAuth(app);db=c.getFirestore(app);await b.setPersistence(auth,b.browserLocalPersistence);$('login').disabled=false;$('elderToggle').disabled=false;$('elderToggle').onclick=()=>{$('elderLogin').hidden=!$('elderLogin').hidden};$('elderLogin').onsubmit=async e=>{e.preventDefault();const entered=$('elderCode').value.normalize('NFKC').trim().toLowerCase();const code=/^[0-9]{1,2}$/.test(entered)?'elder'+entered.padStart(2,'0'):entered;try{await b.signInWithEmailAndPassword(auth,code+'@family-calendar.example',$('elderPassword').value);$('elderPassword').value=''}catch(err){$('status').textContent='長輩登入失敗（V1.9）：'+(err.code||'unknown')+'。請確認代號與密碼。'}};$('login').onclick=()=>b.signInWithPopup(auth,new b.GoogleAuthProvider()).catch(e=>{$('status').textContent=e.message});$('logout').onclick=()=>b.signOut(auth);let generation=0;b.onAuthStateChanged(auth,async u=>{const g=++generation;if(off)off();user=u;member=false;viewer=false;events=[];clear();$('form').hidden=true;$('elderSummary').hidden=true;document.body.classList.remove('elder');$('save').disabled=true;$('logout').hidden=!u;$('login').hidden=!!u;$('elderToggle').hidden=!!u;$('elderLogin').hidden=true;draw();if(!u){$('status').textContent='尚未登入';return}try{const token=await b.getIdTokenResult(u);const elder=token.signInProvider==='password';let snap=await c.getDoc(c.doc(db,elder?'elderViewers':'familyMembers',u.email));if(g!==generation)return;if(!snap.exists())throw Error('未列入白名單');if(!elder&&(token.signInProvider!=='google.com'||!u.emailVerified))throw Error('登入方式不符');viewer=elder;member=!elder;user={...u,label:snap.data().name||u.displayName||u.email};$('status').textContent=user.label+(viewer?' · 長輩唯讀模式':' · 已登入');$('form').hidden=!member;$('elderSummary').hidden=!viewer;document.body.classList.toggle('elder',viewer);$('save').disabled=!member;draw();off=c.onSnapshot(c.collection(db,'events'),s=>{if(g!==generation)return;events=s.docs.map(d=>({...d.data(),id:d.id}));draw()},e=>{events=[];draw();$('status').textContent='同步失敗：'+e.message})}catch(e){if(g===generation)$('status').textContent='無家庭權限：請確認白名單與登入帳號。'}});$('form').onsubmit=async e=>{e.preventDefault();if(!member)return;let data=Object.fromEntries(['title','date','time','category','repeat','note'].map(k=>[k,$(k).value]));if(!data.title.trim())return;if(data.repeat==='lunar'&&lunar(parse(data.date)).leap){alert('請選擇非閏月作為重複日期');return}data.by=user.label;try{if(edit)await c.updateDoc(c.doc(db,'events',edit),data);else await c.addDoc(c.collection(db,'events'),data);selected=data.date;month=parse(selected);clear();draw()}catch(err){alert(err.message)}}}catch(e){$('status').textContent='Firebase 載入失敗：'+e.message}

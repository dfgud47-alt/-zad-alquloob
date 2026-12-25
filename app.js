const groups=[
 {title:"🕌 الصلوات في وقتها",items:[["fajr","الفجر"],["dhuhr","الظهر"],["asr","العصر"],["maghrib","المغرب"],["isha","العشاء"]],ex:true},
 {title:"🌤️ الترديد وراء الأذان",items:[["af","أذان الفجر"],["ad","أذان الظهر"],["aa","أذان العصر"],["am","أذان المغرب"],["ai","أذان العشاء"]],ex:false},
 {title:"🤎 النوافل",items:[["qiyam","قيام الليل"],["duha","صلاة الضحى"],["shaf","صلاة الشفع"],["witr","الوتر"]],ex:true},
 {title:"🌿 السنن الرواتب (12 ركعة)",items:[["rawatibFajr","ركعتان قبل الفجر"],["rawatibDhuhrBefore","أربع ركعات قبل الظهر"],["rawatibDhuhrAfter","ركعتان بعد الظهر"],["rawatibMaghrib","ركعتان بعد المغرب"],["rawatibIsha","ركعتان بعد العشاء"]],ex:true},
 {title:"🌿 الأذكار",items:[["waking","أذكار الاستيقاظ"],["morning","أذكار الصباح"],["evening","أذكار المساء"],["sleep","أذكار النوم"]],ex:false},
 {title:"🌸 سنن الاستيقاظ والنوم",items:[["siwak","السواك"],["wuduSleep","الوضوء قبل النوم"]],ex:false}
];
const items=groups.flatMap(g=>g.items.map(([id,name])=>({id,name,ex:g.ex})));
const key="zadAlquloobV1";
let db={}; try{db=JSON.parse(localStorage.getItem(key)||"{}")||{}}catch(e){db={}}
let profile={};try{profile=JSON.parse(localStorage.getItem("zadAlquloobProfile")||"{}")||{}}catch(e){profile={}}
let reminderPrefs={};try{reminderPrefs=JSON.parse(localStorage.getItem("zadAlquloobReminders")||"{}")||{}}catch(e){reminderPrefs={}}
let selected=localDate(new Date()),vm=new Date(),sm=new Date();
function localDate(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function applyProfile(){document.getElementById("periodBox").hidden=profile.gender!=="female";document.getElementById("setupOverlay").hidden=!!profile.gender;}
function rec(d=selected){return db[d]||(db[d]={checks:{},period:false,fasts:{}})}
function save(){localStorage.setItem(key,JSON.stringify(db))}
function num(n){return new Intl.NumberFormat("ar").format(n)}
function allowed(it,r){return !(r.period&&it.ex)}
function total(r){const a=items.filter(i=>allowed(i,r)),done=a.filter(i=>r.checks&&r.checks[i.id]).length;return {done,n:a.length,p:a.length?Math.round(done/a.length*100):0}}
function hijriParts(d){
 try{
  const p=new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn",{day:"numeric",month:"numeric",year:"numeric"}).formatToParts(d);
  return {day:+p.find(x=>x.type==="day").value,month:+p.find(x=>x.type==="month").value,year:+p.find(x=>x.type==="year").value};
 }catch(e){return {day:0,month:0,year:0}}
}
function hijriLabel(d){try{return new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(d)}catch(e){return ""}}
function monthName(d){return d.toLocaleDateString("ar",{month:"long",year:"numeric"})}
function weekStart(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-x.getDay());return x}
function weekKey(d){return localDate(weekStart(d))}
function weekResult(start){
 let days=0,sum=0;
 for(let i=0;i<7;i++){
  const d=new Date(start);d.setDate(d.getDate()+i);const r=db[localDate(d)];
  if(!r||r.period)continue;
  const t=total(r);
  if(t.n===0)continue;
  days++;sum+=t.p;
 }
 const avg=days?Math.round(sum/days):0;
 return {days,avg,earned:days>=5&&avg>=80};
}
function earnedWeeks(){
 const keys=Object.keys(db).sort(),seen=new Set(),out=[];
 keys.forEach(k=>{const d=new Date(k+"T12:00:00"),s=weekStart(d),wk=localDate(s);if(seen.has(wk))return;seen.add(wk);const r=weekResult(s);if(r.earned)out.push({key:wk,...r})});
 return out.sort((a,b)=>a.key.localeCompare(b.key));
}
function renderToday(){
 const r=rec();
 const date=new Date(selected+"T12:00:00");
 document.getElementById("todayLabel").textContent=date.toLocaleDateString("ar",{weekday:"long",year:"numeric",month:"long",day:"numeric"});
 document.getElementById("hijriToday").textContent=hijriLabel(date);
 const periodButton=document.getElementById("periodToggle");
 periodButton.textContent=r.period?"إلغاء عذر الحيض":"تفعيل عذر الحيض";
 periodButton.setAttribute("aria-pressed",String(!!r.period));
 periodButton.classList.toggle("is-active",!!r.period);
 document.getElementById("taskGroups").innerHTML=groups.map(g=>`<h3 class="group-title">${g.title}</h3><div class="task-card">${g.items.map(([id,name])=>{
  const it=items.find(x=>x.id===id),off=!allowed(it,r);
  return `<div class="task-row ${off?"disabled":""}"><input type="checkbox" data-id="${id}" id="${id}" ${r.checks&&r.checks[id]?"checked":""} ${off?"disabled":""}><label for="${id}">${name}</label>${off?'<span class="tag">مستثناة بالعذر</span>':""}</div>`;
 }).join("")}</div>`).join("");
 document.querySelectorAll("[data-id]").forEach(el=>el.onchange=e=>{r.checks[e.target.dataset.id]=e.target.checked;save();renderAll()});
 const t=total(r);document.getElementById("progressText").textContent=num(t.p)+"٪";
 document.getElementById("progressBar").style.width=t.p+"%";
 document.getElementById("progressHint").textContent=`${num(t.done)} من ${num(t.n)} أعمال متاحة للتسجيل.`;
 renderFasts(r,date);
 const kg=document.getElementById("kahfGroup");
 if(date.getDay()===5){kg.hidden=false;kg.innerHTML=`<h3>📖 ورد الجمعة</h3><div class="fasting-item"><input type="checkbox" id="kahfCheck" ${r.checks&&r.checks.kahf?"checked":""}><label for="kahfCheck">قراءة سورة الكهف</label></div>`;document.getElementById("kahfCheck").onchange=e=>{r.checks.kahf=e.target.checked;save()};}else{kg.hidden=true;kg.innerHTML=""}
}
function renderFasts(r,date){
 const h=hijriParts(date),dow=date.getDay(),isMon=dow===1,isThu=dow===4,isWhite=[13,14,15].includes(h.day);
 const options=[];
 if(isMon)options.push(["mon","صيام الاثنين"]);
 if(isThu)options.push(["thu","صيام الخميس"]);
 if(isWhite)options.push(["white","صيام الأيام البيض ("+h.day+")"]);
 let box=document.getElementById("fastingGroup");
 if(!options.length){box.innerHTML=`<h3>🌙 الصيام النافلة</h3><p class="hint">لا يوجد خيار صيام مرتبط بهذا اليوم. تظهر خيارات الاثنين والخميس والأيام البيض في أيامها.</p>`;return}
 box.innerHTML=`<h3>🌙 الصيام النافلة</h3>`+options.map(([id,label])=>`<div class="fasting-item"><input type="checkbox" id="fast-${id}" data-fast="${id}" ${r.fasts&&r.fasts[id]?"checked":""} ${r.period?"disabled":""}><label for="fast-${id}">${label}</label>${r.period?'<small>مستثنى بالعذر</small>':""}</div>`).join("");
 box.querySelectorAll("[data-fast]").forEach(el=>el.onchange=e=>{r.fasts=r.fasts||{};r.fasts[e.target.dataset.fast]=e.target.checked;save();renderStars()});
}
function renderCal(){
 document.getElementById("monthTitle").textContent=monthName(vm);
 const grid=document.getElementById("calendarGrid"),y=vm.getFullYear(),m=vm.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();
 grid.innerHTML="";
 for(let i=0;i<first;i++)grid.insertAdjacentHTML("beforeend",'<div class="day blank"></div>');
 for(let n=1;n<=days;n++){
  const d=localDate(new Date(y,m,n)),r=db[d];let cl="",mark="";
  if(r){if(r.period){cl="excuse";mark="عذر"}else{const t=total(r);if(t.p>=80){cl="done";mark="✓"}else if(t.done){cl="some";mark="•"}}}
  if(earnedWeeks().some(w=>{const s=new Date(w.key+"T12:00:00");const e=new Date(s);e.setDate(e.getDate()+6);const cur=new Date(d+"T12:00:00");return cur>=s&&cur<=e}))mark=mark+" ⭐";
  grid.insertAdjacentHTML("beforeend",`<button class="day ${cl} ${d===localDate(new Date())?"today":""}" data-date="${d}">${num(n)}<small>${mark}</small></button>`);
 }
 grid.querySelectorAll("[data-date]").forEach(b=>b.onclick=()=>{selected=b.dataset.date;document.querySelector('[data-tab="today"]').click();renderToday()});
}
function monthRecords(d){const target=hijriParts(d),a=[];Object.keys(db).forEach(k=>{const dt=new Date(k+"T12:00:00"),h=hijriParts(dt);if(h.year===target.year&&h.month===target.month)a.push(db[k])});return a}
function renderStats(){
 document.getElementById("statsMonth").textContent=hijriLabel(sm).replace(/^[^،]+،\\s*/,"");
 const rs=monthRecords(sm),active=rs.filter(r=>total(r).done>0).length,exc=rs.filter(r=>r.period).length,valid=rs.filter(r=>!r.period&&total(r).n),avg=valid.length?Math.round(valid.reduce((s,r)=>s+total(r).p,0)/valid.length):0;
 document.getElementById("activeDays").textContent=num(active);document.getElementById("average").textContent=num(avg)+"٪";document.getElementById("excuseDays").textContent=num(exc);
 document.getElementById("taskStats").innerHTML=items.map(i=>{const a=rs.filter(r=>allowed(i,r)),done=a.filter(r=>r.checks&&r.checks[i.id]).length,p=a.length?Math.round(done/a.length*100):0;return `<div class="statrow">${i.name}<b>${num(done)} / ${num(a.length)} · ${num(p)}٪</b><div class="mini"><i style="width:${p}%"></i></div></div>`}).join("");
}
function renderStars(){
 const weeks=earnedWeeks();document.getElementById("starCount").textContent=num(weeks.length);
 document.getElementById("starGarden").innerHTML=weeks.length?weeks.map((w,i)=>`<div class="garden-star"><span>⭐</span><b>الأسبوع ${num(i+1)}</b><small>${w.key} · ${num(w.avg)}٪</small></div>`).join(""):'<p class="hint">ستظهر نجمتك الأولى هنا بعد إكمال أسبوعكِ.</p>';
}
function renderAll(){renderToday();renderCal();renderStats();renderStars()}
document.getElementById("periodToggle").addEventListener("click",()=>{
 if(profile.gender!=="female")return;
 const r=rec();
 r.period=!r.period;
 r.fasts=r.fasts||{};
 if(r.period)r.fasts={};
 save();
 renderAll();
});
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>{document.querySelectorAll("nav button,.panel").forEach(x=>x.classList.remove("active"));b.classList.add("active");document.getElementById(b.dataset.tab).classList.add("active")});
function shift(d,n){return new Date(d.getFullYear(),d.getMonth()+n,1)}
document.getElementById("prevMonth").onclick=()=>{vm=shift(vm,-1);renderCal()};
document.getElementById("nextMonth").onclick=()=>{vm=shift(vm,1);renderCal()};
document.getElementById("statsPrev").onclick=()=>{sm=shift(sm,-1);renderStats()};
document.getElementById("statsNext").onclick=()=>{sm=shift(sm,1);renderStats()};
document.getElementById("saveProfile").onclick=()=>{const gender=document.getElementById("genderSelect").value;if(!gender){alert("اختاري الجنس أولًا");return}profile={gender};localStorage.setItem("zadAlquloobProfile",JSON.stringify(profile));applyProfile();renderAll()};
function loadReminderFields(){["morningTime","eveningTime","sleepTime","fastTime"].forEach(id=>{if(reminderPrefs[id])document.getElementById(id).value=reminderPrefs[id]})}
function reminderTick(){if(!("Notification" in window)||Notification.permission!=="granted")return;const now=new Date(),day=localDate(now),hm=String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0");const labels={morningTime:"حان وقت أذكار الصباح",eveningTime:"حان وقت أذكار المساء",sleepTime:"حان وقت أذكار النوم",fastTime:"تذكير بالصيام النافلة غدًا"};Object.keys(labels).forEach(id=>{if(reminderPrefs[id]===hm){const k="zadReminder_"+day+"_"+id;if(!localStorage.getItem(k)){new Notification("زاد القلوب",{body:labels[id]});localStorage.setItem(k,"1")}}})}
document.getElementById("enableReminders").onclick=async()=>{if(!("Notification" in window)){document.getElementById("reminderStatus").textContent="هذا المتصفح لا يدعم الإشعارات.";return}const permission=await Notification.requestPermission();if(permission!=="granted"){document.getElementById("reminderStatus").textContent="لم يتم السماح بالإشعارات.";return}["morningTime","eveningTime","sleepTime","fastTime"].forEach(id=>reminderPrefs[id]=document.getElementById(id).value);localStorage.setItem("zadAlquloobReminders",JSON.stringify(reminderPrefs));document.getElementById("reminderStatus").textContent="تم تفعيل التذكيرات أثناء فتح التطبيق.";reminderTick()};
loadReminderFields();applyProfile();renderAll();setInterval(reminderTick,30000);
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));

const DBKEY="ironRoutine_v1";
const defaultData=()=>({profile:{weight:54,goal:60,pushups:10,start:new Date().toISOString().slice(0,10)},checks:{},sets:{},completed:{},habits:{},foods:{},notes:{},checkins:[],logs:[]});
let db=loadDB(), selectedDay=dayNumber(), timer=null, remaining=90, deferredPrompt=null;
function loadDB(){try{return {...defaultData(),...JSON.parse(localStorage.getItem(DBKEY)||"{}")}}catch(e){return defaultData()}}
function save(){localStorage.setItem(DBKEY,JSON.stringify(db))}
function $(id){return document.getElementById(id)}
function iso(d){return d.toISOString().slice(0,10)}
function dateFor(n){let d=new Date(db.profile.start+"T12:00:00");d.setDate(d.getDate()+n-1);return d}
function dayNumber(){let now=new Date();now.setHours(12,0,0,0);let start=new Date(db.profile.start+"T12:00:00");return Math.max(1,Math.min(21,Math.floor((now-start)/86400000)+1))}
function fmtDate(d){return d.toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"})}
function week(n){return Math.ceil(n/7)}
const workouts=[
 {name:"Upper A",type:"STRENGTH",duration:"35–45 min",desc:"Chest, shoulders and triceps. Smooth reps; stop before your form breaks.",items:[
  ["Push-up","3","6–10","Chest · triceps","Hands just outside shoulders; body stays straight. Use incline push-ups if needed."],
  ["Incline push-up","2","8–12","Chest · triceps","Hands on a stable, immovable surface. Lower chest towards the edge."],
  ["Pike push-up","2","5–8","Shoulders","Hips high; bend elbows and lower head between hands. Reduce range if needed."],
  ["Backpack overhead press","2","8–12","Shoulders · triceps","Hold backpack securely by its handle/straps; brace your trunk and press overhead."]
 ]},
 {name:"Lower + core",type:"STRENGTH",duration:"35–45 min",desc:"Legs, glutes and trunk. Start bodyweight; add backpack load only when stable.",items:[
  ["Backpack squat","3","10–15","Quads · glutes","Keep whole foot grounded; squat as deep as comfortable without losing control."],
  ["Reverse lunge","2","8–10 / leg","Quads · glutes","Step back, lower under control; hold a wall lightly for balance if needed."],
  ["Glute bridge","3","12–15","Glutes","Brace abdomen; raise hips without arching lower back."],
  ["Standing calf raise","3","15–20","Calves","Use a wall for balance; pause at the top and lower slowly."],
  ["Front plank","3","20–45 sec","Core","Squeeze glutes; keep ribs down and stop before hips sag."]
 ]},
 {name:"Active recovery",type:"RECOVERY",duration:"15–30 min",desc:"Easy movement. You should finish feeling fresher, not exhausted.",items:[
  ["Easy walk","1","15–25 min","Recovery","Comfortable pace; you can speak in full sentences."],
  ["Gentle mobility","1","5–8 min","Mobility","Move gently through shoulders, hips and ankles; no forced stretching."]
 ]},
 {name:"Upper B",type:"STRENGTH",duration:"35–45 min",desc:"Back, arms and chest. Keep your spine neutral and use controlled pulling.",items:[
  ["One-arm backpack row","3","10–12 / side","Back · biceps","Support one hand on a stable surface; pull elbow towards hip."],
  ["Push-up","3","6–10","Chest · triceps","Use incline variation if needed; keep body aligned."],
  ["Backpack biceps curl","2","10–15","Biceps","Keep elbows near sides; avoid swinging the load."],
  ["Backpack reverse fly","2","10–12","Rear shoulders · upper back","Hinge at hips, soft elbows, light load; stop if shoulder pinches."],
  ["Superman hold","2","15–25 sec","Back extensors","Lift gently; don't crank the neck or overextend the lower back."]
 ]},
 {name:"Recovery",type:"RECOVERY",duration:"Optional 15–20 min",desc:"Keep the day easy. No hard strength work.",items:[
  ["Easy walk","1","15–20 min optional","Recovery","Comfortable pace only."],
  ["Gentle stretching","1","5 min optional","Mobility","Only pain-free gentle movement."]
 ]},
 {name:"Full body",type:"STRENGTH",duration:"30–40 min",desc:"Moderate full-body session. Do not turn this into a race or max-effort circuit.",items:[
  ["Push-up","2","6–10","Chest · triceps","Leave 1–3 good reps in reserve."],
  ["Backpack squat","3","10–15","Quads · glutes","Secure load and keep reps controlled."],
  ["Backpack row","3","10–12","Back · biceps","Neutral spine; pause briefly at the top."],
  ["Reverse lunge","2","8 / leg","Legs · glutes","Use bodyweight if balance is uncertain."],
  ["Dead bug","2","8 / side","Core","Keep lower back gently in contact with floor."]
 ]},
 {name:"Complete rest",type:"REST",duration:"Rest day",desc:"No planned workout. Recovery is part of getting stronger.",items:[
  ["Rest","1","No exercise required","Recovery","Normal daily movement is fine. Prioritize food and sleep."]
 ]}
];
const habits=["Train or complete the planned recovery","Eat regular meals with a protein source","Drink water through the day","Sleep 7–9 hours"];
const foods=[["Breakfast protein","Eggs / milk / curd / paneer"],["Lunch protein","Dal / chana / rajma / soy"],["Snack","Milk / curd / peanuts / eggs"],["Dinner protein","Dal / soy / paneer / eggs / fish / meat"],["Enough energy","Rice / roti / potatoes / fruit"]];
function routineFor(n){return workouts[(n-1)%7]}
function weekRepTarget(text,n){
 const m=text.match(/^(\\d+)[–-](\\d+)(.*)$/);
 if(!m)return text;
 const low=Number(m[1]), high=Number(m[2]), bump=Math.min(week(n)-1,Math.max(0,high-low));
 return (low+bump)+"–"+high+m[3];
}
function checked(n){return db.checks[n]||[]}
function doneCount(n){return checked(n).length}
function completedDays(){return Object.keys(db.completed).filter(k=>db.completed[k]).length}
function trainingDays(){return Object.keys(db.completed).filter(k=>db.completed[k]&&routineFor(+k).type==="STRENGTH").length}
function showToast(t){let el=$("toast");el.textContent=t;el.style.display="block";setTimeout(()=>el.style.display="none",2100)}
function switchView(v){document.querySelectorAll(".view").forEach(x=>x.classList.toggle("active",x.id==="view-"+v));document.querySelectorAll("[data-view]").forEach(x=>x.classList.toggle("active",x.dataset.view===v));if(v==="progress")renderProgress();if(v==="nutrition")renderNutrition();if(v==="workout")renderWorkout()}
function renderCalendar(id){let el=$(id);el.innerHTML="";for(let n=1;n<=21;n++){let b=document.createElement("button");b.className="day"+(n===selectedDay?" selected":"")+(db.completed[n]?" done":"")+(n===dayNumber()?" today":"");b.innerHTML=`<span>${dateFor(n).toLocaleDateString(undefined,{weekday:"short"})}</span><b>${n}</b>`;b.title=fmtDate(dateFor(n))+" · "+routineFor(n).name;b.onclick=()=>{selectedDay=n;renderAll()};el.append(b)}}
function renderOverview(){let completed=completedDays(),pct=Math.round(completed/21*100),w=routineFor(dayNumber());$("heroTitle").textContent=completed===21?"21 days complete. Keep building.":`Day ${dayNumber()}. Build the habit.`;$("heroDesc").textContent="Four focused strength sessions each week. Track every set, recover properly and build gradually.";$("heroProgress").innerHTML=pct+`%<small>21-day plan completed</small>`;$("mainProgress").style.width=pct+"%";$("progressCaption").textContent=`${completed} of 21 days completed`;$("statWorkouts").textContent=trainingDays()+" / 12";$("statStreak").textContent=streak()+" days";$("statWeight").textContent=(db.profile.weight||54)+" kg";$("homeWorkoutTitle").textContent=w.name;$("homeWorkoutMeta").textContent=w.type+" · "+w.duration;$("homeWorkoutBadge").textContent=w.type;$("homeWorkoutDesc").textContent=w.desc;$("calendar").innerHTML="";renderCalendar("calendar");renderHomeHabits();renderRecent();$("homeOpenWorkout").onclick=()=>{selectedDay=dayNumber();switchView("workout")};$("continueBtn").onclick=()=>{selectedDay=dayNumber();switchView("workout")}}
function streak(){let s=0;for(let n=dayNumber();n>=1&&db.completed[n];n--)s++;return s}
function renderHomeHabits(){let el=$("homeHabits");el.innerHTML="";habits.forEach((h,i)=>{let l=document.createElement("label");l.className="habitrow tiny";let c=document.createElement("input");c.type="checkbox";c.checked=(db.habits[dayNumber()]||[]).includes(i);c.onchange=()=>toggleHabit(dayNumber(),i,c.checked);l.append(c,document.createTextNode(h));el.append(l)})}
function renderRecent(){let el=$("recentActivity"),arr=Object.keys(db.completed).filter(k=>db.completed[k]).sort((a,b)=>b-a).slice(0,4);el.innerHTML=arr.length?"":"<div class='empty'>No completed sessions yet. Your first checkmark starts the record.</div>";arr.forEach(n=>{let d=document.createElement("div");d.className="historyrow";d.innerHTML=`<span>Day ${n} · ${routineFor(+n).name}</span><b class="good">✓ Complete</b>`;el.append(d)})}
function toggleHabit(n,i,on){let a=db.habits[n]||[];db.habits[n]=on?[...new Set([...a,i])]:a.filter(x=>x!==i);save()}
function renderWorkout(){renderCalendar("workoutCalendar");let w=routineFor(selectedDay),items=w.items; $("sessionDay").textContent=`DAY ${selectedDay} · ${fmtDate(dateFor(selectedDay))}`;$("sessionTitle").textContent=w.name;$("sessionMeta").textContent=w.type+" · "+w.duration;$("sessionBadge").textContent=w.type;$("sessionDesc").textContent=w.desc;$("sessionNotes").value=db.notes[selectedDay]||"";let list=$("exerciseList");list.innerHTML="";
 items.forEach((it,i)=>{let row=document.createElement("div");row.className="exercise";let top=document.createElement("div");top.className="exercise-top";let cb=document.createElement("input");cb.type="checkbox";cb.className="check";cb.checked=checked(selectedDay).includes(i);cb.setAttribute("aria-label","Complete "+it[0]);cb.onchange=()=>toggleExercise(selectedDay,i,cb.checked);let main=document.createElement("div");main.className="exercise-main";main.innerHTML=`<div class="exercise-title">${it[0]}</div><div class="exercise-meta">${it[1]} sets · ${it[2]} · ${it[3]}</div><div class="exercise-note">${it[4]}</div>`;top.append(cb,main);row.append(top);
 let sets=document.createElement("div");sets.className="set-controls";let completed=db.sets[selectedDay+"_"+i]||[];for(let s=1;s<=Number(it[1]);s++){let chip=document.createElement("button");chip.className="set-chip"+(completed.includes(s)?" done":"");chip.textContent=`Set ${s} ${completed.includes(s)?"✓":"○"}`;chip.onclick=()=>toggleSet(selectedDay,i,s);sets.append(chip)}let rest=document.createElement("button");rest.className="textbtn";rest.textContent="Start rest timer";rest.onclick=()=>startTimer(90);sets.append(rest);row.append(sets);list.append(row)});
 let count=doneCount(selectedDay),pct=Math.round(count/items.length*100);$("sessionProgress").style.width=pct+"%";$("sessionCount").textContent=`${count} / ${items.length} exercises checked`;$("completeDayBtn").textContent=db.completed[selectedDay]?"Completed ✓":"Complete session";$("completeDayBtn").onclick=()=>{if(!db.completed[selectedDay]&&count<items.length&&!confirm("Some exercises are unchecked. Mark this day complete anyway?"))return;db.completed[selectedDay]=!db.completed[selectedDay];save();renderAll();showToast(db.completed[selectedDay]?"Day completed. Good work.":"Completion mark removed.")}}
function toggleExercise(n,i,on){let a=checked(n);db.checks[n]=on?[...new Set([...a,i])]:a.filter(x=>x!==i);save();renderWorkout();renderOverview()}
function toggleSet(n,i,s){let k=n+"_"+i,a=db.sets[k]||[];db.sets[k]=a.includes(s)?a.filter(x=>x!==s):[...a,s];save();renderWorkout()}
function renderNutrition(){let el=$("foodList");el.innerHTML="";let a=db.foods[iso(new Date())]||[];foods.forEach((f,i)=>{let row=document.createElement("label");row.className="foodrow";let left=document.createElement("div");left.innerHTML=`<div class="mealname">${f[0]}</div><div class="macro">${f[1]}</div>`;let cb=document.createElement("input");cb.type="checkbox";cb.checked=a.includes(i);cb.onchange=()=>{let v=db.foods[iso(new Date())]||[];db.foods[iso(new Date())]=cb.checked?[...new Set([...v,i])]:v.filter(x=>x!==i);save();renderNutrition()};row.append(left,cb);el.append(row)});let pct=Math.round(a.length/foods.length*100);$("foodCount").textContent=a.length+" / "+foods.length+" items";$("foodProgress").style.width=pct+"%";$("foodCaption").textContent=pct+"% of food checklist completed";let p=Math.round((db.profile.weight||54)*1.6),q=Math.round((db.profile.weight||54)*2);$("proteinTarget").textContent=p+"–"+q+" g"}
function renderProgress(){let logs=db.checkins||[];$("logWeight").value=db.profile.weight||"";$("logPushups").value=db.profile.pushups??"";$("logDate").value=iso(new Date());$("checkinHistory").innerHTML=logs.length?"":"<div class='empty'>No check-ins saved yet.</div>";logs.slice().reverse().forEach(x=>{let r=document.createElement("div");r.className="historyrow";r.innerHTML=`<span>${x.date}<div class="tiny muted">${x.pushups??"—"} clean push-ups · Waist ${x.waist||"—"}</div></span><b>${x.weight} kg</b>`;$("checkinHistory").append(r)});$("trainingHistory").innerHTML="";let days=Object.keys(db.completed).filter(k=>db.completed[k]).sort((a,b)=>b-a);if(!days.length)$("trainingHistory").innerHTML="<div class='empty'>No completed workouts yet.</div>";days.forEach(n=>{let r=document.createElement("div");r.className="historyrow";r.innerHTML=`<span>Day ${n} · ${routineFor(+n).name}</span><b class="good">✓</b>`;$("trainingHistory").append(r)});drawChart(logs)}
function drawChart(logs){let c=$("weightChart"),ctx=c.getContext("2d"),w=c.width,h=c.height;ctx.clearRect(0,0,w,h);ctx.strokeStyle="#314437";ctx.lineWidth=1;for(let i=1;i<4;i++){let y=i*h/4;ctx.beginPath();ctx.moveTo(35,y);ctx.lineTo(w-15,y);ctx.stroke()}if(!logs.length){ctx.fillStyle="#9caf9f";ctx.font="16px system-ui";ctx.fillText("Log your first weekly check-in",35,110);$("chartCaption").textContent="No weight data yet.";return}let vals=logs.map(x=>Number(x.weight)).filter(Number.isFinite),min=Math.min(...vals)-1,max=Math.max(...vals)+1;if(max-min<2){min-=1;max+=1}ctx.strokeStyle="#b6ef77";ctx.lineWidth=4;ctx.beginPath();logs.forEach((x,i)=>{let xx=40+i*(w-80)/Math.max(1,logs.length-1),yy=h-25-(Number(x.weight)-min)/(max-min)*(h-55);if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy)});ctx.stroke();logs.forEach((x,i)=>{let xx=40+i*(w-80)/Math.max(1,logs.length-1),yy=h-25-(Number(x.weight)-min)/(max-min)*(h-55);ctx.fillStyle="#d8ffad";ctx.beginPath();ctx.arc(xx,yy,6,0,Math.PI*2);ctx.fill()});$("chartCaption").textContent=`${logs.length} check-in(s) · ${vals[0]} to ${vals[vals.length-1]} kg`}
$("saveCheckin").onclick=()=>{let weight=Number($("logWeight").value),pushups=$("logPushups").value===""?null:Number($("logPushups").value),waist=$("logWaist").value,date=$("logDate").value||iso(new Date());if(!weight||weight<30||weight>200){showToast("Enter a valid body weight.");return}db.checkins=db.checkins||[];db.checkins.push({date,weight,pushups,waist});db.checkins.sort((a,b)=>a.date.localeCompare(b.date));db.profile.weight=weight;if(pushups!==null)db.profile.pushups=pushups;save();renderProgress();renderOverview();showToast("Check-in saved.")};
$("saveNotes").onclick=()=>{db.notes[selectedDay]=$("sessionNotes").value;save();showToast("Session notes saved.")};
function renderAll(){renderOverview();renderWorkout();renderNutrition();renderProgress()}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>switchView(b.dataset.view)));
$("settingsBtn").onclick=()=>{$("profileWeight").value=db.profile.weight;$("profileGoal").value=db.profile.goal;$("profilePushups").value=db.profile.pushups;$("profileStart").value=db.profile.start;$("settingsModal").classList.add("open")};
$("closeSettings").onclick=()=>$("settingsModal").classList.remove("open");
$("saveSettings").onclick=()=>{let weight=Number($("profileWeight").value),goal=Number($("profileGoal").value),push=Number($("profilePushups").value),start=$("profileStart").value;if(weight>=30&&weight<=200)db.profile.weight=weight;if(goal>=30&&goal<=250)db.profile.goal=goal;if(push>=0&&push<=100)db.profile.pushups=push;if(start)db.profile.start=start;selectedDay=dayNumber();save();$("settingsModal").classList.remove("open");renderAll();showToast("Profile updated.")};
$("resetAll").onclick=()=>{if(confirm("This permanently deletes all IRON ROUTINE data from this browser. Continue?")){db=defaultData();selectedDay=1;save();$("settingsModal").classList.remove("open");renderAll();showToast("App data reset.")}};
$("exportData").onclick=()=>{let blob=new Blob([JSON.stringify(db,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="iron-routine-backup.json";a.click();URL.revokeObjectURL(a.href)};
$("importBtn").onclick=()=>$("importFile").click();
$("importFile").onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let x=JSON.parse(await f.text());if(!x.profile||!x.completed)throw Error();db={...defaultData(),...x};save();renderAll();showToast("Backup restored.")}catch(err){showToast("That backup file is not valid.")}};
function setTimer(s){remaining=s;$("timerDisplay").textContent=fmtTimer(remaining)}
function fmtTimer(s){return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
function startTimer(s){if(s)setTimer(s);if(timer){clearInterval(timer);timer=null}$("timerStart").textContent="Pause";timer=setInterval(()=>{remaining--; $("timerDisplay").textContent=fmtTimer(remaining);if(remaining<=0){clearInterval(timer);timer=null;$("timerStart").textContent="Start";showToast("Rest finished. Next set when ready.");if("vibrate" in navigator)navigator.vibrate([180,80,180])}},1000)}
$("timerStart").onclick=()=>{if(timer){clearInterval(timer);timer=null;$("timerStart").textContent="Resume"}else startTimer()};
$("timerReset").onclick=()=>{if(timer)clearInterval(timer);timer=null;$("timerStart").textContent="Start";setTimer(90)};
document.querySelectorAll("[data-timer]").forEach(b=>b.onclick=()=>{if(timer)clearInterval(timer);timer=null;$("timerStart").textContent="Start";setTimer(Number(b.dataset.timer))});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("installBtn").hidden=false});
$("installBtn").onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;$("installBtn").hidden=true};
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
renderAll();setTimer(90);

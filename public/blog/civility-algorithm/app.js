'use strict';
const byId=id=>document.getElementById(id);
const links=byId('links'), toggle=document.querySelector('.hamburger');
function nav(open){
  links.classList.toggle('open',open);
  toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Close article navigation':'Open article navigation');
}
toggle.addEventListener('click',()=>nav(!links.classList.contains('open')));
document.addEventListener('click',e=>{if(!toggle.contains(e.target))nav(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&links.classList.contains('open')){nav(false);toggle.focus()}});
const items=Array.from(links.querySelectorAll('a[href^="#"]'));
function progress(){
  const total=document.documentElement.scrollHeight-innerHeight;
  byId('progress').style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/(total||1)))+')';
  let section=items.filter(el=>document.querySelector(el.hash).getBoundingClientRect().top<140).pop();
  if(total-scrollY<6) section=items[items.length-1];
  items.forEach(a=>{if(a===section)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
window.addEventListener('scroll',progress,{passive:true});window.addEventListener('resize',progress);progress();
function buttons(id,attr,current){
  byId(id).querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset[attr]===String(current))));
}
const canonical=document.querySelector('link[rel=canonical]').href;
for(const b of document.querySelectorAll('button.copy')){
  const old=b.textContent;
  b.setAttribute('aria-live','polite');
  b.addEventListener('click',async()=>{
    const val=b.dataset.copy==='link'?canonical:byId('bibtex').textContent;
    let ok=false;
    try {await navigator.clipboard.writeText(val);ok=true;}catch{
      const f=document.createElement('textarea');f.value=val;f.style.cssText='position:fixed;opacity:0;left:0;top:0';document.body.appendChild(f);f.select();
      try{ok=document.execCommand('copy')}catch{}f.remove();
    }
    if(!ok) { window.prompt('Copy this text',val);return; }
    b.textContent='Copied';setTimeout(()=>b.textContent=old,2200);
  });
}

const {corridor,events,counts}=window.study;
const pct=(v,max)=>(v*100/max).toFixed(4)+'%';
const tick=(t,max,txt=t)=>'<span class="tick" style="left:'+pct(t,max)+'">'+txt+'</span>';
const ticks=(marks,max)=>'<div class="axis">'+marks.map(t=>tick(t,max)).join('')+'</div>';
const mark=(a,b,max,cls)=>'<span class="band '+cls+'" style="left:'+pct(a,max)+';width:'+pct(b-a,max)+'"></span>';
const chart=(id,html,description)=>{
  const target=byId(id);
  target.innerHTML=html;
  target.setAttribute('aria-label',description);
};
const minutes=v=>v+' minute'+(v===1?'':'s');
const upload=byId('upload');
function experiments(){
  const u=Number(upload.value);
  byId('upload-time').textContent=u+' min';
  const normal=[5,10,15], changed=[10+u,15+u,5+u];
  const description=[];
  function panel(values,heading){
    let s='<div class="lab-panel"><h4>'+heading+'</h4>';
    description.push(heading);
    values.forEach((v,i)=>{
      const who=['Maya','Leo','Me'][i];
      s+='<div class="lab-line"><span>'+who+'</span><span class="lab-track">'+mark(0,v,20,i===2?'hot':'ink')+'</span><b>'+v+' min</b></div>';
      description.push(who+' '+v+' min');
    });
    return s+'<div class="lab-scale">'+ticks([0,5,10,15,20],20)+'</div></div>';
  }
  chart('lab-chart',panel(normal,'We take our turns')+panel(changed,'I go first'),description.join('. '));
  byId('lab-answer').innerHTML='I get my result <strong>'+minutes(10-u)+' earlier</strong>. Maya and Leo each get theirs <strong>'+minutes(5+u)+' later</strong>. '+(u?'The three of us spend <strong>'+minutes(3*u)+' more</strong> waiting for results in total.':'The three of us spend the same total time waiting for results.');
}
upload.addEventListener('input',experiments);
experiments();

function replay(key){
  buttons('scenarios','scene',key);
  const [left,straight]=events[key],max=68;
  function lane(label,at,windows,color){
    return '<div class="lane-label"><span>'+label+'</span><strong class="'+color+'">Crosses at '+at+' s</strong></div><div class="track">'+windows.map(([a,b])=>mark(a,b,max,'go')).join('')+'<i class="pin '+color+'" style="left:'+pct(at,max)+'"></i></div>'+ticks([0,...windows.flat().filter(t=>t>0&&t<max),max],max);
  }
  chart('signal',lane('Orange car turning left',left,[[14,36]],'turn')+lane('One car going straight',straight,[[0,12],[58,68]],'straight')+'<div class="clock-label">Seconds since the orange car reached the queue</div>',
    'The turn arrow is green from 14 to 36 seconds. The orange car turns at '+left+' seconds. The light for straight traffic turns red at 12 seconds and green again at 58 seconds. The car going straight crosses at '+straight+' seconds.');
  byId('replay-answer').innerHTML=({
    queue:'The orange car is sixth in line. The driver going straight gets through with <strong>two seconds of green to spare</strong>.',
    gap:'The orange car gets a gap right away and turns <strong>8 seconds earlier</strong>. Four drivers waiting to turn each lose 2 seconds. Everyone going straight gets through on time.',
    blocked:'The orange car still turns <strong>8 seconds earlier</strong>. The driver going straight misses the green and crosses <strong>48 seconds later</strong>.'
  })[key];
}
byId('scenarios').querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>replay(btn.dataset.scene)));
replay('blocked');

byId('queue-history').innerHTML='<div class="count-title">Extra cars waiting to go straight</div><div class="extra-plot"><span class="count2">2</span><span class="count1">1</span><div class="extra-bars">'+counts.slice(0,-1).map(n=>'<span style="height:'+50*n+'%"></span>').join('')+'</div>'+ticks([0,8,24,40,58,76],76)+'</div><div class="clock-label">Seconds since the orange car reached the queue</div>';

const number = n=>n.toLocaleString('en-US');
const shortClock = s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const focusCar=corridor['1680'].car;
const route=byId('route-chart');
const labels=[
  'Only six seconds separate the two trips at the first light.',
  'The gap has grown from 6 seconds to a full minute.',
  'At the third light the car is 64 seconds behind. Choose light 4 to see how much of that delay sticks.',
  'The driver reaches this light on red in the first trip and on green in the second. Skipping 40 seconds of red cuts the gap from 64 seconds to 24.',
  'The gap grows again. The same driver now crosses 76 seconds later.',
  'The trip ends 84 seconds later. This is the difference at the last light alone, including all the time lost and regained along the way.'
];
route.innerHTML='<div class="route-head"><span>Light</span><span>Fewer</span><span>More</span><span>Time behind</span></div>'+focusCar.map(([a,b],i)=>
 '<button type="button" aria-pressed="false" aria-label="Light '+(i+1)+', '+a+' seconds with fewer attempts versus '+b+' seconds with more. '+(b-a)+' seconds later."><span class="station">'+(i+1)+'</span><span>'+shortClock(a)+'</span><span>'+shortClock(b)+'</span><span class="gap-line"><i style="width:'+pct(b-a,84)+'"></i></span><strong>+'+(b-a)+' s</strong></button>').join('');
function pickLight(i){
  route.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  byId('route-note').innerHTML='<strong>Light '+(i+1)+'. </strong>'+labels[i];
}
route.querySelectorAll('button').forEach((b,i)=>b.addEventListener('click',()=>pickLight(i)));
pickLight(3);
const volume=byId('volume');
function commute(){
  const pair=corridor[volume.value], low=pair['0.05'],high=pair['0.4'];
  const row=({attempt,time})=>'<div class="trip-label"><span>'+attempt.toFixed(1)+'% of turning drivers tried to cut in</span><strong>'+clock(time)+'</strong></div><div class="trip-track">'+mark(0,240,510,'ink')+mark(240,time,510,'hot')+'</div>';
  const diff=high.time-low.time;
  byId('travel').innerHTML=row(low)+row(high)+'<div class="explain">With more drivers cutting in, the average trip took <strong>'+duration(diff)+' longer</strong>, an increase of <strong>'+(100*diff/low.time).toFixed(1)+'%</strong>.</div>';
  const bins=[['Earlier or unchanged',pair.n_faster+pair.n_same],['Under 90 s later',pair.n_under90],['At least 90 s later',pair.n_90]];
  byId('outcomes').innerHTML='<h4>What happened to the '+number(pair.n)+' drivers who went straight through?</h4>'+bins.map(([label,n],i)=>'<div class="bin"><span>'+label+'</span><span class="scale"><i style="width:'+pct(n,pair.n)+'"></i></span><b>'+number(n)+'</b><b>'+(100*n/pair.n).toFixed(1)+'%</b></div>').join('')+'<div class="pop-note">Median change <b>+'+pair.median_s+' s</b><span></span>95th percentile <b>+'+pair.p95_s+' s</b></div>';
}
volume.addEventListener('change',commute);
commute();
const passed=byId('passed');
function bottleneck(){
  const c=Number(passed.value),gap=Math.max(42-c,0),q=40*gap,seconds=90*q/c;
  byId('passed-count').textContent=c;
  const levels=[0,10,20,30,40];
  byId('backlog-bars').innerHTML='<div class="queue-title">Cars still waiting after each quarter hour</div><div class="rise">'+levels.map(t=>'<div><b>'+t*gap+'</b><i style="height:'+pct(t*gap,1100)+'"></i><span>'+t*1.5+' min</span></div>').join('')+'</div>';
  byId('backlog-answer').innerHTML=q?'Every cycle leaves <strong>'+gap+' more '+(gap===1?'car':'cars')+'</strong> in line. After an hour, serving the <strong>'+q+' cars</strong> ahead of a new arrival would take about <strong>'+duration(seconds)+'</strong>.':'All 42 cars can get through in one cycle. No backlog carries over to the next green.';
}
passed.addEventListener('input',bottleneck);bottleneck();

function clock(seconds) {
  const tenths = Math.round(seconds*10);
  return Math.floor(tenths/600)+' min '+((tenths%600)/10).toFixed(1)+' s';
}
function duration(seconds) {
  const whole = Math.round(seconds);
  return [whole>=60 && Math.floor(whole/60)+' min',whole%60 && (whole%60)+' s'].filter(Boolean).join(' ') || '0 s';
}

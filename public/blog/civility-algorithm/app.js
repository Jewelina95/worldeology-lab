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

window.civility={
  "cases": {
    "traffic": [
      425.65291637226005,
      414.4189509938333,
      402.4013746309148,
      389.66823499073524,
      376.2135289413071,
      362.14233944734633,
      347.49800011970734
    ],
    "labs": [
      0,
      0,
      0,
      0,
      1
    ],
    "seminar": [
      0,
      1,
      1,
      1,
      1
    ]
  },
  "secondsByMask": [
    425.65291637226005,
    421.16348797727755,
    414.4405854601477,
    409.3538491826043,
    412.2276394703328,
    407.6891262797211,
    400.38834133714624,
    395.2461343526156,
    416.9938570838375,
    412.0272694541251,
    405.4790401501476,
    400.0508104063114,
    402.98253555491584,
    397.9566002375836,
    390.24605342579105,
    385.01200197811966,
    410.3445589371766,
    405.1865137514628,
    398.1080531974209,
    392.3835210817294,
    395.9587295993483,
    390.96804703692044,
    383.38312566828967,
    377.713560554762,
    400.21593442051426,
    394.98537486371885,
    387.8189918199612,
    382.0029166541156,
    385.16123616534935,
    379.76906459783385,
    371.8730388318898,
    366.26942549946534,
    411.34357703422717,
    406.51077494697324,
    399.5239592981387,
    394.1978113925317,
    397.05105596854037,
    392.2567960184275,
    384.3760157280656,
    379.17325293214975,
    401.8784026638812,
    396.8473504202767,
    389.73708215261394,
    384.0313801306449,
    386.720841078226,
    381.70784939963147,
    373.8132447089822,
    368.4719157245336,
    393.66703365878163,
    388.66502800389543,
    380.97349735701647,
    375.27665951895847,
    378.4561332698932,
    373.2913751825374,
    365.1805793084337,
    359.5657019084137,
    382.93424933548715,
    377.62039505093816,
    369.900484287393,
    364.01168137824163,
    366.83713098321743,
    361.26450584678713,
    353.2708063266366,
    347.49800011970734
  ]
};
/* All summary figures use the same conditional response row. */
(() => {
const el=id=>document.getElementById(id);
const label=x=>Number((100*x).toFixed(2))+'%';
const profile=window.civility;
const layers=profile.cases;
const setText=(key,txt)=>el(key).textContent=txt;
const matrix=(title,rows)=>'<div class="pattern"><h4>'+title+'</h4><div class="rounds"><span>Round</span>'+[1,2,3,4,5,6].map(n=>'<small>'+n+'</small>').join('')+
  [0,1,2,3].map((j)=>'<b>'+('ABCD'[j])+'</b>'+rows.map(v=>'<span aria-label="'+(v>>j&1?'helps':'does not help')+'"><i class="'+(v>>j&1?'act':'rest')+'"></i></span>').join('')).join('')+
  '<b>Count</b>'+rows.map(v=>'<b>'+bits(v)+'</b>').join('')+'</div></div>';
function bits(n){let count=0;for(;n;n&=n-1)count++;return count}
el('matrix').innerHTML=matrix('A different pair each round',[3,5,9,6,10,12])+matrix('Three full rounds, three empty',[15,15,15,0,0,0]);
function chain(row,sign){
  const s=[];
  row.forEach((v,k)=>{
    while(s.length>1){
      const [i,j]=s.slice(-2);
      if(sign*((j-i)*(v-row[j])-(k-j)*(row[j]-row[i]))>0)break;
      s.pop();
    }
    s.push(k);
  });
  return s;
}
function point(h,s,x){
  const at=s.findIndex(v=>v>=x),j=s[at];
  if(j===x)return {value:h[j],text:'Always '+j+' participant'+(j===1?'':'s')+'.'};
  const i=s[at-1],t=(x-i)/(j-i);
  return {value:h[i]*(1-t)+h[j]*t,text:i+' participant'+(i===1?'':'s')+' in '+label(1-t)+' of rounds, '+j+' in the rest.'};
}
function independent(h,p){
  const a=h.slice();
  for(let j=h.length-1;j>0;j--)for(let i=0;i<j;i++)a[i]=(1-p)*a[i]+p*a[i+1];
  return a[0];
}
const press=(id,attr,value)=>el(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset[attr]===String(value)?'true':'false'));
let minimum=4;
function frontier(){
  const p=Number(el('rate').value)/100, h=[0,1,2,3,4].map(i=>+(i>=minimum));
  const x=4*p,low=chain(h,1),high=chain(h,-1),lo=point(h,low,x),hi=point(h,high,x),ind=independent(h,p);
  setText('rate-out',label(p));setText('frontier-title','What can we predict at '+label(p)+' participation?');
  const X=t=>66+t*96,Y=t=>235-197*t;
  const points=[...low,...high.slice().reverse()].map(i=>X(i)+','+Y(h[i])).join(' ');
  let a='<svg viewBox="0 0 476 286" class="chart-svg" aria-hidden="true">';
  for(const j of [0,.25,.5,.75,1])a+='<path stroke="#d6dcdd" fill="none" d="M64 '+Y(j)+' H451"/><text x="55" y="'+(Y(j)+6)+'" text-anchor="end">'+label(j)+'</text>';
  a+='<polygon points="'+points+'" fill="#a9c9df" fill-opacity=".55" stroke="#44617d" stroke-width="2.3"/>';
  for(let i=0;i<=4;i++)a+='<circle cx="'+X(i)+'" cy="'+Y(h[i])+'" r="6.5" fill="#183b5a"/><text x="'+X(i)+'" text-anchor="middle" y="268">'+i+'</text>';
  a+='<path d="M'+X(x)+' 26V243" stroke="#ad411d" stroke-dasharray="3 4"/><path d="M'+X(x)+' '+Y(lo.value)+'V'+Y(hi.value)+'" stroke-width="7" stroke="#cd4118" stroke-linecap="round"/>';
  a+='<circle cx="'+X(x)+'" cy="'+Y(ind)+'" r="7" fill="#fcfbf7" stroke-width="3.2" stroke="#ad3914"/></svg>';
  el('hull-plot').innerHTML=a;
  el('hull-plot').setAttribute('aria-label', 'With '+minimum+' needed and participation of '+label(p)+', the probability ranges from '+label(lo.value)+' to '+label(hi.value)+'.');
  const item=(key,y,txt)=>'<div><div><b>'+key+'</b><strong>'+label(y)+'</strong></div><p>'+txt+'</p></div>';
  el('hull-note').innerHTML=item('Lowest possible',lo.value,lo.text)+item('Independent',ind,'Everyone decides separately.')+item('Highest possible',hi.value,hi.text);
}
el('rate').addEventListener('input',frontier);
el('rule-tabs').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{minimum=+b.dataset.rule;press('rule-tabs','rule',minimum);frontier()}));
frontier();
let mask=11;
const streetBtns=el('street-select');
streetBtns.innerHTML=Array.from({length:6},(_,i)=>'<button type="button" aria-label="Use the 5 percent rule at light '+(i+1)+'">'+(i+1)+'</button>').join('');
const fmt=x=>Math.floor(x/60)+'m '+(x%60).toFixed(1)+'s';
function street(){
  const results=profile.secondsByMask, h=layers.traffic,k=bits(mask),actual=results[mask],delta=actual-h[k];
  streetBtns.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',mask>>i&1?'true':'false'));
  document.querySelectorAll('#street-map [data-mask]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mask===mask?'true':'false'));
  const count=(k===1?'1 light':k+' lights');
  const row=(a,b)=>'<div><span>'+a+'</span><strong>'+b+'</strong></div>';
  el('street-output').innerHTML=row('Your choice · '+count,fmt(actual))+row('Mean of all choices · '+count,fmt(h[k]))+row('Your choice vs. random',Math.abs(delta)<.05?'Same time':Math.abs(delta).toFixed(1)+'s '+(delta<0?'faster':'slower'));
  const ht=v=>(v-330)+'%';
  el('profile-bars').innerHTML='<div class="bar-title">Average trip in seconds</div><div class="traffic-bars">'+h.map((v,i)=>'<div class="track-k"><div class="bar-k '+(k===i?'picked':'')+'" style="height:'+ht(v)+'"><b>'+v.toFixed(0)+'</b></div>'+(k===i?'<i style="bottom:'+ht(actual)+'"></i>':'')+'<span>'+i+'</span></div>').join('')+'</div><div class="plot-x">Lights where only 5% of opportunities are taken</div>';
  el('profile-bars').setAttribute('aria-label','Mean trip seconds with zero to six more orderly groups, respectively '+h.map(t=>t.toFixed(1)).join(', ')+'. Vertical scale starts at 330 seconds.');
}
streetBtns.querySelectorAll('button').forEach((b,i)=>b.addEventListener('click',()=>{mask^=1<<i;street()}));
document.querySelectorAll('#street-map [data-mask]').forEach(b=>b.addEventListener('click',()=>{mask=+b.dataset.mask;street()}));
street();
const modeProb=(h,p)=>{
 const k=(h.length-1)*p;
 return [point(h,h.map((_,i)=>i),k).value,independent(h,p),(1-p)*h[0]+p*h[h.length-1]];
};
const policies=['Spread evenly','Independent','Together'];
function race(mode){
 const i=['split','ind','joint'].indexOf(mode),prob=modeProb(layers.labs,.5)[i],n=prob*16;
 el('pace-view').innerHTML='<div class="squares" aria-hidden="true">'+Array.from({length:16},(_,j)=>'<i class="'+(j<n?'full':'empty')+'"></i>').join('')+'</div><div><strong>'+n+' in 16</strong><span>rounds with a full window</span></div><div><strong>'+(14*prob)+' days</strong><span>of shared time per round, on average</span></div>';
}
el('pacing-tabs').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{press('pacing-tabs','mode',b.dataset.mode);race(b.dataset.mode)}));
race('split');
function compare(){
 const p=Number(el('joint-rate').value)/100;setText('joint-out',label(p));
 function group(title,h){return '<div class="mirror-col"><h4>'+title+'</h4>'+modeProb(h,p).map((v,i)=>'<div class="pair-lab"><div>'+policies[i]+'<b>'+label(v)+'</b></div><div class="coupler"><i style="width:'+(v*100)+'%"></i></div></div>').join('')+'</div>'}
 el('mirror').innerHTML=group('All four labs wait',layers.labs)+group('At least one person asks',layers.seminar);
}
el('joint-rate').addEventListener('input',compare);compare();
})();

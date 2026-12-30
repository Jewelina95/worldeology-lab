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
  const row=({attempt,time})=>'<div class="trip-label"><span>'+attempt.toFixed(1)+'% of peak turn decisions led to an attempt</span><strong>'+clock(time)+'</strong></div><div class="trip-track">'+mark(0,240,510,'ink')+mark(240,time,510,'hot')+'</div>';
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


window.trafficProfile={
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
window.civilityInputs=[{"name": "Traffic", "h": [425.65291637226005, 414.4189509938333, 402.4013746309148, 389.66823499073524, 376.2135289413071, 362.14233944734633, 347.49800011970734], "p": 0.5, "target": 360}, {"name": "AI labs", "h": [0, 0, 0, 0, 1], "p": 0.5, "target": 0.9}, {"name": "Seminar", "h": [0, 1, 1, 1, 1], "p": 0.5, "target": 0.9}];
/* All summary figures use the same conditional response row. */
(() => {
const el=id=>document.getElementById(id);
const label=x=>Number((100*x).toFixed(2))+'%';
const profile=window.trafficProfile;
const layers=profile.cases;
const setText=(key,txt)=>el(key).textContent=txt;
const matrix=(title,rows)=>'<div class="pattern"><h4>'+title+'</h4><div class="rounds"><span>Round</span>'+[1,2,3,4,5,6].map(n=>'<small>'+n+'</small>').join('')+
  [0,1,2,3].map((j)=>'<b>'+('ABCD'[j])+'</b>'+rows.map(v=>'<span aria-label="'+(v>>j&1?'helps':'does not help')+'"><i class="'+(v>>j&1?'act':'rest')+'"></i></span>').join('')).join('')+
  '<b>Count</b>'+rows.map(v=>'<b>'+bits(v)+'</b>').join('')+'</div></div>';
function bits(n){let count=0;for(;n;n&=n-1)count++;return count}
el('matrix').innerHTML=matrix('A different pair each round',[3,5,9,6,10,12])+matrix('Three full rounds, three empty',[15,15,15,0,0,0]);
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
})();
/* civility(h, p, target). The numeric kernel knows nothing about the examples. */
function civility(h,p,target=null){
  const n=h.length-1;
  if(n<1 || !h.every(Number.isFinite) || !Number.isFinite(p) || p<0 || p>1)
    throw Error('Enter at least two finite outcomes and a probability between zero and one.');
  function chain(side){
    const s=[];
    for(let k=0;k<=n;k++){
      while(s.length>1){
        const i=s[s.length-2],j=s[s.length-1];
        if(side*((j-i)*(h[k]-h[j])-(k-j)*(h[j]-h[i]))>0)break;
        s.pop();
      }
      s.push(k);
    }
    return s;
  }
  function mix(path,x){
    let a=0,b=path.length-1;
    while(a<b){let m=(a+b)>>1;if(path[m]<x)a=m+1;else b=m}
    const j=path[b];if(j===x)return {value:h[j],q:{[j]:1}};
    const i=path[b-1],w=(x-i)/(j-i);
    return {value:(1-w)*h[i]+w*h[j],q:{[i]:1-w,[j]:w}};
  }
  function weights(prob){
    const a=Array(n+1).fill(0);
    if(prob===0||prob===1){a[n*prob]=1;return a}
    const mode=Math.min(n,Math.floor((n+1)*prob));a[mode]=1;
    for(let i=mode;i>0;i--)a[i-1]=a[i]*i*(1-prob)/((n-i+1)*prob);
    for(let i=mode;i<n;i++)a[i+1]=a[i]*(n-i)*prob/((i+1)*(1-prob));
    const norm=a.reduce((x,y)=>x+y,0);
    return a.map(v=>v/norm);
  }
  const dot=(row,q)=>row.reduce((s,v,i)=>s+v*q[i],0);
  const L=chain(1),U=chain(-1),low=mix(L,n*p),high=mix(U,n*p),q=weights(p);
  const out={n,p,independent:dot(h,q),lower:low.value,upper:high.value,lower_counts:low.q,upper_counts:high.q,q,L,U,curve:v=>dot(h,weights(v))};
  if(target===null)return out;
  const dir=h[n]>h[0]?1:-1, g=h.map(v=>dir*v),t=dir*target;
  if(!Number.isFinite(target)||g[n]===g[0]||g.some((v,i)=>i&&v<g[i-1]))throw Error('To solve for a target, the row must rise or fall without reversing, and change at least once.');
  function crossing(path){
    if(t<=g[0])return 0;
    for(let a=1;a<path.length;a++){
      const i=path[a-1],j=path[a];
      if(g[j]>=t)return (i+(j-i)*(t-g[i])/(g[j]-g[i]))/n;
    }
    return null;
  }
  function bisect(){
    if(t<=g[0])return 0;if(t>g[n])return null;if(t===g[n])return 1;
    const d=g.map(v=>v-t);
    let a=0,b=1;
    while(b-a>1e-12){
      const m=(a+b)/2;
      if(dot(d,weights(m))>=0)b=m;else a=m;
    }
    return b;
  }
  out.dir=dir;out.goal=dir>0?'at least':'at most';out.target=target;
  out.required={favorable:crossing(dir>0?U:L),independent:bisect(),robust:crossing(dir>0?L:U)};
  return out;
}

(() => {
  const el=id=>document.getElementById(id);
  const nfmt=(v,d=2)=>String(Number(v.toFixed(d)));
  const pc=v=>v===null?'Unreachable':v>0&&v<.00005?'&lt;0.005%':v<1&&v>.99995?'&gt;99.995%':nfmt(100*v)+'%';
  const simplepc=v=>nfmt(v*100,2)+'%';
  const clockval=s=>{const ds=Math.round(s*10);return Math.floor(ds/600)+'m '+(ds%600/10).toFixed(1)+'s'};
  const fmt=(v,unit)=>unit==='prob'?pc(v):unit==='seconds'?clockval(v):Number(v.toPrecision(7)).toString();
  const inputs=window.civilityInputs;
  const appData=[{name:'Two of four',h:[0,0,1,1,1],p:.5,target:.9},...inputs];
  const inp=el('hinput'),rate=el('rate'),target=el('target'),range=el('tune-target'),err=el('invalid');
  let active=0, valid=null,unit='prob';
  function say(n){return n===0?'no one':n===1?'1 participant':n+' participants'}
  function describe(q){
    const entries=Object.entries(q);
    const words=n=>unit==='seconds'?+n+' light'+(+n===1?'':'s'):say(+n);
    if(entries.length===1)return words(entries[0][0])+' in every round';
    const [[a,u],[b]]=entries;
    return words(a)+' in '+pc(u)+' of rounds and '+words(b)+' in the rest';
  }
  function readout(s){
    const val=x=>fmt(x,unit),good=s.dir>0?s.upper:s.lower,bad=s.dir>0?s.lower:s.upper;
    const cell=(label,v,r,mod='')=>'<div class="answer-row '+mod+'"><span>'+label+'</span><b>'+v+'</b><b>'+pc(r)+'</b></div>';
    const box=el('answer');
    box.innerHTML='<div class="eyebrow">Results for '+s.n+' participants</div>'+
      '<div class="answer-row head"><span>Timing</span><span>Mean at '+simplepc(s.p)+'</span><span>Rate needed</span></div>'+
      cell('Favorable',val(good),s.required.favorable)+cell('Independent',val(s.independent),s.required.independent,'sel')+
      cell('Least favorable',val(bad),s.required.robust)+
      '<p>The last column gives the minimum participation rate for a mean of '+s.goal+' <strong>'+val(s.target)+'</strong>.</p>';
    el('witness').innerHTML='<p><strong>Lowest mean ('+val(s.lower)+')</strong> &nbsp; '+describe(s.lower_counts)+'.</p><p><strong>Highest mean ('+val(s.upper)+')</strong> &nbsp; '+describe(s.upper_counts)+'.</p><p>For each count, pick a group of that size uniformly at random. Other arrangements can tie these limits.</p>';
  }
  function plane(h,s){
    const n=s.n,lo=Math.min(h[0],h[n]),hi=Math.max(h[0],h[n]);
    const label=y=>unit==='prob'?simplepc(y):Number(y.toPrecision(4)).toString();
    const m=el('plane').getBoundingClientRect().width;
    const w=Math.min(660,Math.max(285,Math.round(m||450))),H=w<400?205:244;
    const ticks=[0,.25,.5,.75,1];
    const left=8+7*Math.max(...ticks.map(v=>label(lo+v*(hi-lo)).length));
    const X=r=>left+(w-21-left)*r,Y=v=>H-28-(v-lo)/(hi-lo)*(H-43);
    const path=pts=>pts.map(([x,y])=>X(x).toFixed(3)+','+Y(y).toFixed(3)).join(' ');
    let code='<svg class="envelope" aria-hidden="true" viewBox="0 0 '+w+' '+H+'">';
    for(const t of ticks){
      const y=lo+(hi-lo)*t;
      code+='<path class="grid-line" d="M'+left+' '+Y(y)+'H'+(w-21)+'"/><text text-anchor="end" x="'+(left-6)+'" y="'+(Y(y)+4)+'">'+label(y)+'</text><text text-anchor="middle" x="'+X(t)+'" y="'+(H-6)+'">'+simplepc(t)+'</text>';
    }
    const hull=[...s.L,...s.U.slice().reverse()].map(k=>[k/n,h[k]]);
    const steps=Math.min(360,Math.max(120,n*2));
    code+='<polygon points="'+path(hull)+'" fill="#c9dfeb" stroke="#6689a3" fill-opacity=".68"/>';
    if(s.target>=lo&&s.target<=hi)code+='<path stroke="#872d10" stroke-dasharray="5 4" stroke-width="1.5" d="M'+left+' '+Y(s.target)+'H'+(w-21)+'"/>';
    code+='<polyline fill="none" stroke-width="2.6" stroke="#184972" points="'+path(Array.from({length:steps+1},(_,i)=>[i/steps,s.curve(i/steps)]))+'"/>';
    if(n<=24)h.forEach((v,i)=>{code+='<circle cx="'+X(i/n)+'" cy="'+Y(v)+'" r="3.7" fill="#1b405e"/>'});
    code+='<path stroke="#c34215" opacity=".48" stroke-dasharray="2 3" d="M'+X(s.p)+' 14V'+(H-27)+'"/><path stroke="#c34215" stroke-width="5.5" stroke-linecap="round" d="M'+X(s.p)+' '+Y(s.lower)+'V'+Y(s.upper)+'"/><circle cx="'+X(s.p)+'" cy="'+Y(s.independent)+'" r="5.5" fill="#fffaf0" stroke="#b9360d" stroke-width="2.6"/></svg>';
    el('plane').innerHTML=code;
    el('plane').setAttribute('aria-label','At '+simplepc(s.p)+' participation the minimum mean is '+label(s.lower)+', the independent mean is '+label(s.independent)+' and the maximum is '+label(s.upper)+'.');
  }
  function refresh(via){
    valid=null;
    el('copy-result').textContent='';
    const p=+rate.value/100;
    el('rate-out').textContent=simplepc(p);
    try{
      let data=inp.value.trim();
      if(data.startsWith('[')&&data.endsWith(']'))data=data.slice(1,-1);
      const tokens=data.replaceAll('，',',').split(',');
      if(tokens.length<2||tokens.length>201||tokens.some(w=>!w.trim()||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(w.trim())))throw Error('Enter at least two numbers separated by commas, starting with the outcome for zero participants. The chart accepts up to 201 numbers.');
      const h=tokens.map(Number),lo=Math.min(...h),hi=Math.max(...h);
      if(!h.every(Number.isFinite)||Math.max(Math.abs(lo),Math.abs(hi))>1e12)throw Error('Enter finite outcomes up to 10¹² in absolute value. Rescale larger units.');
      if(hi===lo)throw Error('This outcome is constant. Every arrangement gives '+lo+'. Change an entry to compute a participation threshold.');
      if(via==='targetSlider')target.value=Number((lo+(hi-lo)*Number(range.value)/1000).toPrecision(10));
      if(via==='h'&&target.value===''&&active===4)target.value=Number(((hi+lo)/2).toPrecision(10));
      if(!target.value.trim()||!Number.isFinite(target.valueAsNumber)||Math.abs(target.valueAsNumber)>1e12)throw Error('Enter a target in the same units as the row.');
      const t=target.valueAsNumber;
      if(via!=='targetSlider')range.value=String(Math.round(1000*(t-lo)/(hi-lo)));
      const s=civility(h,p,t);
      valid={h,p,target:t};el('calculated').hidden=false;err.hidden=true;
      range.setAttribute('aria-valuetext',String(t));el('ylabel').textContent=unit==='seconds'?'Mean trip time (seconds)':unit==='prob'?'Chance of success':'Mean outcome';
      readout(s);plane(h,s);
    }catch(e){err.textContent=e.message;err.hidden=false;el('calculated').hidden=true}
    el('copycalc').disabled=el('exportcalc').disabled=!valid;
  }
  function select(i){
    active=i;
    el('calculator').querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.pick)===i)));
    const c=appData[i];
    unit=i===1?'seconds':i===4?'number':'prob';
    inp.value=c?c.h.join(', '):'';rate.value=c?c.p*100:50;target.value=c?c.target:'';
    el('hhelp').textContent=[
      'Each count from 0 to 4 scores 1 if at least two act, and 0 otherwise. A target of 0.9 means 90% success.',
      'For each number of lights using the 5% rule, enter the mean trip time in seconds. A target of 360 means six minutes.',
      'All four labs must wait. A target of 0.9 means a full evaluation window in 90% of rounds.',
      'One willing student suffices. A target of 0.9 means someone asks in 90% of rounds.',
      'Enter one number per count from zero to everyone, separated by commas. Use a rising or falling row. Enter the target in the same units.'][i];
    inp.style.height='auto';inp.style.height=Math.min(158,Math.max(44,inp.scrollHeight+2))+'px';
    if(i===4){inp.focus();target.placeholder='Choose a goal'}
    refresh('load');
    if(i===4)err.hidden=true;
  }
  el('calculator').querySelectorAll('[data-pick]').forEach(b=>b.addEventListener('click',()=>select(+b.dataset.pick)));
  el('revert').addEventListener('click',()=>select(active));
  document.querySelectorAll('[data-try]').forEach(a=>a.addEventListener('click',()=>select(+a.dataset.try)));
  inp.addEventListener('input',()=>{
    if(active!==4){active=4;unit='number';el('calculator').querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.pick===4)));el('hhelp').textContent='Enter your own outcomes and target in matching units. Use 0 to 1 for probabilities.'}
    inp.style.height='auto';inp.style.height=Math.min(158,Math.max(44,inp.scrollHeight+2))+'px';refresh('h');
  });
  rate.addEventListener('input',()=>refresh('p'));target.addEventListener('input',()=>refresh('target'));range.addEventListener('input',()=>refresh('targetSlider'));
  el('copycalc').addEventListener('click',async()=>{
    if(!valid)return;
    const code='from civility_profile import civility\nprint(civility(['+valid.h.join(', ')+'], '+valid.p+', '+valid.target+'))';
    try{await navigator.clipboard.writeText(code);el('copy-result').textContent='Copied. Run alongside civility_profile.py.'}catch{el('copy-result').textContent=code}
  });
  el('exportcalc').addEventListener('click',()=>{
    if(!valid)return;
    const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(valid,null,2)],{type:'application/json'}));
    a.href=url;a.download='my_case.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  });
  let width=innerWidth;
  window.addEventListener('resize',()=>{if(width!==innerWidth){width=innerWidth;if(valid)refresh('resize')}});
  select(0);
})();

/* Each case presents the same query at the same starting rate. */
(() => {
 const inputs=window.civilityInputs;
 const pc=v=>Number((v*100).toFixed(2))+'%';
 function weights(n,p){
   const m=n*p,a=Math.floor(m),b=Math.min(n,a+1);
   const q=Array(n+1).fill(0);q[a]=1-(m-a);q[b]+=m-a;
   return q;
 }
 function schedule(s,key){
    if(key===0)return s.q;
    if(key===1)return weights(s.n,s.p);
    const a=Array(s.n+1).fill(0);a[0]=1-s.p;a[s.n]=s.p;return a;
 }
 function mean(h,q){return h.reduce((x,y,i)=>x+y*q[i],0)}
 const label=(x,t)=>t==='seconds'?Math.floor(Math.round(10*x)/600)+'m '+((Math.round(x*10)%600)/10).toFixed(1)+'s':pc(x);
 document.querySelectorAll('[data-case]').forEach(node=>{
   const i=+node.dataset.case,{h,p,target}=inputs[i],s=civility(h,p,target),u=node.dataset.unit;
   const buttons=[...node.querySelectorAll('[data-method]')];
   const roles=[...node.querySelectorAll('.count-block')];
   const slots=buttons.map((b,j)=>schedule(s,j));
   function pick(j){
     buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===j)));
     const q=slots[j],m=mean(h,q);
     roles.forEach((g,k)=>{
       g.querySelector('i').style.height=(100*q[k])+'%';
       g.querySelector('.mass').textContent=pc(q[k]);
       g.classList.toggle('zero',q[k]===0);
       g.setAttribute('aria-label',k+' participants, outcome '+h[k].toFixed(u==='seconds'?2:0)+', probability '+pc(q[k]));
     });
     const den=[2**s.n,1,2][j];
     const terms=h.map((v,k)=>(u==='seconds'?v.toFixed(2):v)+' × '+Math.round(den*q[k]));
     const expr=den===1?terms.join(' + '):'('+terms.join(' + ')+') / '+den;
     const equation=expr+(u==='seconds'?' ≈ '+m.toFixed(1)+' seconds':' = '+pc(m));
     node.querySelector('.arithmetic').textContent=equation;
     node.querySelector('.sum-out').textContent=label(m,u);
     node.querySelector('.active-rule').textContent=['Independent choices','Spread evenly','All together'][j];
     node.querySelector('.q-detail').textContent=[
       'Each participant decides independently. The columns show the probability of each count.',
       'Exactly '+(s.n/2)+' of the '+s.n+' participate in each round. Every group of that size is equally likely.',
       'Everyone participates in half the rounds and no one participates in the other half.'
     ][j];
   }
   buttons.forEach((b,j)=>b.addEventListener('click',()=>pick(j)));
   pick(0);
 });
 const slider=document.getElementById('joint-rate');
 function update(){
   const p=Number(slider.value)/100;
   document.getElementById('joint-out').textContent=pc(p);
   const panel=(h,title)=>{
     const s=civility(h,p);
     return '<div class="mirror-col"><h4>'+title+'</h4>'+['Independent','Spread evenly','All together'].map((name,key)=>{
       const value=mean(h,schedule(s,key));
       return '<div class="pair-lab"><div>'+name+'<b>'+pc(value)+'</b></div><div class="coupler"><i style="width:'+value*100+'%"></i></div></div>';
     }).join('')+'</div>';
   };
   document.getElementById('mirror').innerHTML=panel(inputs[1].h,'All four labs wait')+panel(inputs[2].h,'At least one student asks');
 }
 slider.addEventListener('input',update);update();
})();

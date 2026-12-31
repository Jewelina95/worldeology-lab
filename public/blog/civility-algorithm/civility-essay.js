(()=>{
'use strict';
const el=id=>document.getElementById(id), on=(id,f,evt='input')=>el(id).addEventListener(evt,f);
const seg=(id,f)=>{let bs=el(id).querySelectorAll('button');bs.forEach((x,i)=>x.addEventListener('click',()=>{bs.forEach(v=>v.setAttribute('aria-pressed',v===x?'true':'false'));f(i)}));f(0)};
const ink='#173247',teal='#146b60',org='#bf421b',soft='#d2e2e1';
const tx=(x,y,s,size=15,fill=ink,a='start')=>'<text x="'+x+'" y="'+y+'" fill="'+fill+'" font-size="'+size+'" text-anchor="'+a+'">'+s+'</text>';
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="2" fill="'+c+'"/>';
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="white" stroke-width="2"/>';
const svg=(w,h,s,lab)=>'<svg role="img" aria-label="'+lab+'" viewBox="0 0 '+w+' '+h+'">'+s+'</svg>';
const menu=document.querySelector('.hamburger'),links=el('links');
const close=()=>{links.classList.remove('open');menu.setAttribute('aria-expanded','false')};
menu.addEventListener('click',()=>menu.setAttribute('aria-expanded',String(links.classList.toggle('open'))));
links.addEventListener('click',close);
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
const progress=()=>el('progress').style.transform='scaleX('+Math.min(1,Math.max(0,window.scrollY/(document.body.scrollHeight-window.innerHeight)))+')';
window.addEventListener('scroll',progress,{passive:true});progress();
const cost=()=>{let n=+el('yourCost').value;el('secOut').textContent=n+' second'+(n===1?'':'s');el('offerText').textContent='Your limit here is '+n+' / 60 = '+(n/60).toFixed(2)+'. '+(n>=15?'You’d accept an offer that costs you 15 seconds and saves the other person a minute.':'You’d turn down an offer that costs you 15 seconds and saves the other person a minute.');document.querySelector('.tokens').innerHTML=Array.from({length:60},(_,k)=>'<i class="'+(k<n?'on':'')+'"></i>').join('')};on('yourCost',cost);cost();
seg('match',i=>{
const person=k=>'<span class="person '+(k?'y':'')+'">'+(k?'Yes':'No')+'</span>';
el('pairplot').innerHTML=[1,0].map((a,j)=>'<div class="pair"><div>'+person(a)+person(i?1-a:a)+'</div><span class="cap">Pair '+(j+1)+'</span><b>'+(a&&!i?'Both agree':'No agreement')+'</b></div>').join('');
el('pairText').textContent='Two people say yes, two say no. '+(i?'Neither pair has two yes votes.':'One of the two pairs has two yes votes.')});
const sig=()=>{
let a=el('stop1').checked,b=el('stop2').checked,late=a||b;
let w=el('signalSvg').clientWidth<500?360:675,scale=(w-55)/207,X=v=>36+v*scale,s='';
for(let i of [0,1]){
let y=36+i*97,stop=i?b:a,base=90*i,pass=base+((i?late:a)?90:38);
s+=tx(6,y-16,'Light '+(i+1),15)+rect(36,y,207*scale,21,'#efd8ce');
for(let k=0;k<=180;k+=90)s+=rect(X(k),y,Math.min(207-k,40)*scale,21,teal);
if(stop)s+=rect(X(base+38)-2,y-6,5,33,org);
s+=circle(X(pass),y+10.5,7,ink)+tx(X(pass),y+44,'Cross at '+pass+'s',13,ink,pass>=180?'end':'middle');
}
el('signalSvg').innerHTML=svg(w,208,s,'Timeline of the two green lights with your actual crossing times');
el('sigResult').textContent=late?'You arrive 52 seconds later. '+(a&&b?'You get to the second light at 180 seconds, after the second obstruction has cleared.':'You miss one green and catch the next.'):'No extra wait. You cross at 38 seconds and 128 seconds.'};
on('stop1',sig);on('stop2',sig);sig();
const time=s=>{let v=Math.round(s*10);return Math.floor(v/600)+'m '+((v%600)/10).toFixed(1)+'s'};
const fmt=v=>Number(v).toLocaleString('en-US'),pct=v=>(100*v).toFixed(1)+'%';
const road=()=>{
let q=+el('volume').value,x=+el('limit').value,v=el('vision').value;
let a=window.DATA.find(k=>k.q===q&&k.view===(x===0||x===1?'now':v)&&k.weight===x);
let ref=window.DATA.find(k=>k.q===q&&k.weight===1);
const stats=[['All queue · mean',time(ref.mean)],['Selected rule · mean',time(a.mean)],['Mean time ratio',(a.mean/ref.mean).toFixed(3)+'×']];
el('roadstats').innerHTML=stats.map(([k,b])=>'<div class="stat"><span class="cap">'+k+'</span><b>'+b+'</b></div>').join('');
el('hist').innerHTML=a.hist.map((n,j)=>'<div class="histrow" title="'+fmt(n)+' trips"><span>'+['No delay','Under 1 min','1 to &lt;2 min','2 to &lt;3 min','3 to &lt;4 min','4 to &lt;5 min','5 min or more'][j]+'</span><div><i style="width:'+pct(n/a.n)+'"></i></div><b>'+pct(n/a.n)+'</b></div>').join('');
el('roadnote').textContent=fmt(a.n)+' matched trips. '+pct(a.cuts)+' of turning drivers tried to cut. Median extra time '+a.d50+' seconds. The 95th percentile was '+a.d95+' seconds. Of '+fmt(a.under20)+' trips under 20 minutes when everyone queued, '+fmt(a.from20)+' reached an hour. The second bar counts positive delays only.'};
['volume','limit','vision'].forEach(id=>on(id,road,'change'));road();
let first=0;
const lab=()=>{let a=+el('labA').value/100,b=+el('labB').value/100,t=first?[2/13,1/2]:[1/3,4/13],success=a>=t[0]&&b>=t[1],x=v=>43+262*v,y=v=>281-262*v;
el('outA').textContent=a.toFixed(2);el('outB').textContent=b.toFixed(2);
let s=rect(43,19,262,262,'#eee9e2')+rect(x(t[0]),19,262*(1-t[0]),262*(1-t[1]),soft);
s+=tx((x(t[0])+305)/2,58,'Both sign',15,teal,'middle')+tx(49,266,'No deal',15,org);
for(let v of [0,.5,1])s+=tx(x(v),301,v,13,ink,'middle')+tx(29,y(v)+4,v,13,ink,'end');
s+=tx(175,328,'A’s limit',15,ink,'middle')+'<g transform="translate(12,145) rotate(-90)">'+tx(0,0,'B’s limit',14,ink,'middle')+'</g>'+circle(x(a),y(b),7,ink);
el('labMap').innerHTML=svg(328,340,s,'Agreement requires both limits to be inside the green region');
el('labResult').textContent=(success?'Both sign. ':'No deal. ')+(first?'A would need at least 2/13 and B at least 1/2.':'A needs at least 1/3 and B at least 4/13.')};
seg('sequence',i=>{first=i;lab()});on('labA',lab);on('labB',lab);
const team=()=>{
let w=+el('team').value/100,a=+el('prep').value,upper=a/12;
el('teamOut').textContent=w.toFixed(2);el('prepOut').textContent=a;
let help=w>=.5&&w<upper;
let width=el('helpGraph').clientWidth<500?358:660,x=v=>30+(width-62)*v,y=v=>146-9*v;
let s=tx(4,15,'Minutes of work',14)+rect(30,y(a),width-62,146-y(a),soft);
if(upper>.5)s+=rect(x(.5),y(12),x(upper)-x(.5),146-y(12),'#f4c0a4')+tx((x(.5)+x(upper))/2,30,'12',15,org,'middle');
s+=tx(x(.18),y(a)-8,a,15,teal,'middle')+rect(30,146,width-62,1,ink);
for(let v of [0,.25,.5,.75,1])s+=tx(x(v),166,v,13,ink,'middle');
s+=tx(width/2,190,'Shared limit',14,ink,'middle')+circle(x(w),y(help?12:a),7,ink);
el('helpGraph').innerHTML=svg(width,200,s,'Total work depending on how much each person is willing to give up');
el('helpResult').textContent=help?'You’d rescue me. I leave the work to you. We spend 12 minutes in total.':(w<.5?'You’d leave it to me. ':'You’d rescue me. ' )+'I prepare tonight. We spend '+a+' minutes in total.'};
on('team',team);on('prep',team);team();window.addEventListener('resize',()=>{sig();team()});
el('parity').innerHTML=[[0,3,5,6],[1,2,4,7]].map((g,j)=>'<div class="par">'+g.map(n=>'<div class="pattern" aria-label="'+n.toString(2).padStart(3,'0')+'">'+[4,2,1].map(k=>'<i class="'+(n&k?'cut':'')+'"></i>').join('')+'<span>'+(n?'+52 sec':'On time')+'</span></div>').join('')+'<div class="cap">'+(j?'Odd number of cuts':'Even number of cuts')+'</div><b>'+(j?'52':'39')+' sec</b><div>Mean added time</div></div>').join('');
on('copybib',async()=>{try{await navigator.clipboard.writeText(el('bibtex').textContent);el('copybib').textContent='Copied'}catch{const r=document.createRange();r.selectNodeContents(el('bibtex'));const s=getSelection();s.removeAllRanges();s.addRange(r);el('copybib').textContent='Selected for copying'}},'click');
})();

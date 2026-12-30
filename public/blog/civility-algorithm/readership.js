// Only fixed event names. No cookies, session IDs, URL strings or referrers.
(() => {
  if (location.origin !== 'https://worldeology.com' || navigator.doNotTrack === '1' ||
      navigator.globalPrivacyControl || window.self !== window.top) return;
  const endpoint='https://worldeology-civility-insights.lankyflounder32.chatgpt.site/api/count';
  const seen=new Set();
  function count(name) {
    if (seen.has(name) || document.visibilityState!=='visible') return;
    seen.add(name);
    fetch(endpoint, {
      method:'POST', credentials:'omit', referrerPolicy:'no-referrer',
      mode:'cors', cache:'no-store', keepalive:true, body:name,
    }).catch(()=>{}); // The essay and figures also work offline.
  }
  const viaX = new URLSearchParams(location.search).get('utm_source')==='x' ||
    /^https?:\/\/(?:www\.)?(?:t\.co|x\.com|twitter\.com)\//i.test(document.referrer);
  const open=()=>count(viaX?'view_x':'view');
  document.addEventListener('visibilitychange',open);open();
  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      for(const e of entries) if(e.isIntersecting) count(e.target.id==='closing'?'conclusion':'commute');
    });
    for(const id of ['closing','journey-title']){
      const node=document.getElementById(id); if(node)observer.observe(node);
    }
  }
  document.addEventListener('click',ev=>{
    if(!(ev.target instanceof Element))return;
    if(ev.target.closest('a[download]'))count('download');
    if(ev.target.closest('#scenarios button,#route-chart button,#street-map button,#street-select button,.case-card button,.solver button,#comparison button'))count('interact');
  });
  document.addEventListener('input',ev=>{
    if(ev.target instanceof Element && ev.target.matches('#volume,#passed,.solver input,.solver select,.solver textarea,#joint-rate')) count('interact');
  });
})();

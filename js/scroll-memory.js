/* Keeps your place on refresh: remembers the section in view and the offset into it (sessionStorage),
   then restores it once late content (staging iframe, traffic data) has settled. */
(()=>{
  const KEY="dbh-dash-scroll", ids=["principles","tokens","traffic","agents"];
  try{ if("scrollRestoration" in history) history.scrollRestoration="manual"; }catch(e){}
  const secs=()=>ids.map(id=>document.getElementById(id)).filter(Boolean);
  function save(){
    let cur=null; for(const s of secs()){ if(s.getBoundingClientRect().top<=window.innerHeight*0.3) cur=s; }
    const st={y:window.scrollY,id:cur?cur.id:null,off:cur?window.scrollY-(cur.getBoundingClientRect().top+window.scrollY):0};
    try{ sessionStorage.setItem(KEY,JSON.stringify(st)); }catch(e){}
  }
  let saved=null; try{ saved=JSON.parse(sessionStorage.getItem(KEY)||"null"); }catch(e){}
  let user=false, restoring=!!saved && !location.hash;
  const stopOn=()=>{ user=true; restoring=false; };
  ["wheel","touchstart","keydown","mousedown"].forEach(t=>window.addEventListener(t,stopOn,{passive:true,once:true}));
  function target(){
    if(!saved) return 0;
    const el=saved.id&&document.getElementById(saved.id);
    return el? el.getBoundingClientRect().top+window.scrollY+saved.off : saved.y;
  }
  function restore(){ if(!restoring||user) return; window.scrollTo(0,Math.max(0,target())); }
  if(restoring){
    restore();
    window.addEventListener("load",restore);
    const t0=Date.now();
    (function tick(){ restore(); if(restoring&&Date.now()-t0<2500) requestAnimationFrame(tick); else restoring=false; })();
    /* If an unlock reveals the page, restore again */
    new MutationObserver(restore).observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
  }
  let to; window.addEventListener("scroll",()=>{ if(restoring) return; clearTimeout(to); to=setTimeout(save,120); },{passive:true});
  window.addEventListener("pagehide",()=>{ if(!restoring) save(); });
})();

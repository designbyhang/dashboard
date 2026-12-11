/* Keeps your place on refresh: remembers the section in view and the offset into it (sessionStorage),
   then restores it once late content (staging iframe, traffic data, fonts) has settled.
   Why the old version failed: (1) clicking a jump-nav link puts #traffic etc. in the URL, and a URL hash disabled
   restoring, so the browser jumped to that hash section on refresh; (2) html{scroll-behavior:smooth} turned every
   scrollTo into a slow animation that late layout shifts and the retry loop kept restarting; (3) restoring gave up
   after a fixed 2.5s even if the page was still shifting, and while the passcode gate was up there was nothing to scroll. */
(()=>{
  const KEY="dbh-dash-scroll", ids=["principles","tokens","traffic","agents"], de=document.documentElement;
  try{ if("scrollRestoration" in history) history.scrollRestoration="manual"; }catch(e){}
  const secs=()=>ids.map(id=>document.getElementById(id)).filter(Boolean);
  const gated=()=>de.classList.contains("dbh-gated");
  const jump=y=>window.scrollTo({top:Math.max(0,y),left:0,behavior:"instant"}); /* instant beats CSS smooth scrolling */
  function save(){
    if(gated()||restoring) return;
    let cur=null; for(const s of secs()){ if(s.getBoundingClientRect().top<=window.innerHeight*0.3) cur=s; }
    const top=cur?cur.getBoundingClientRect().top+window.scrollY:0;
    const st={y:Math.round(window.scrollY),id:cur?cur.id:null,off:cur?Math.round(window.scrollY-top):0};
    try{ sessionStorage.setItem(KEY,JSON.stringify(st)); }catch(e){}
    /* a stale #hash from a nav click would win over the saved place on refresh, so drop it once we are scrolling */
    if(location.hash){ try{ history.replaceState(history.state,"",location.pathname+location.search); }catch(e){} }
  }
  let saved=null; try{ saved=JSON.parse(sessionStorage.getItem(KEY)||"null"); }catch(e){}
  let nav="navigate"; try{ nav=(performance.getEntriesByType("navigation")[0]||{}).type||"navigate"; }catch(e){}
  /* restore on refresh and back/forward; a fresh visit to a #hash link still goes to that section */
  var restoring=!!saved && (nav==="reload"||nav==="back_forward"||!location.hash);
  let last=-1, quietTimer=null, hardStop=null;
  function target(){
    if(!saved) return 0;
    const el=saved.id&&document.getElementById(saved.id);
    return el? el.getBoundingClientRect().top+window.scrollY+saved.off : saved.y;
  }
  function finish(){
    if(!restoring) return;
    restoring=false; clearTimeout(quietTimer); clearTimeout(hardStop);
    if(ro) ro.disconnect();
  }
  let ro=null;
  function apply(){
    if(!restoring||gated()) return;
    const y=target(); last=y; jump(y);
  }
  if(restoring){
    /* the user taking over always wins */
    ["wheel","touchstart","touchmove","keydown","mousedown","pointerdown"].forEach(t=>window.addEventListener(t,finish,{passive:true,capture:true}));
    apply();
    window.addEventListener("load",apply);
    window.addEventListener("gate:unlocked",apply);
    if(document.fonts&&document.fonts.ready) document.fonts.ready.then(apply);
    /* any height change (traffic panel, agents list, iframe stage, fonts) re-applies until things go quiet */
    if("ResizeObserver" in window){ ro=new ResizeObserver(apply); ro.observe(document.body); const st=document.getElementById("stage-wrap"); if(st) ro.observe(st); }
    new MutationObserver(apply).observe(de,{attributes:true,attributeFilter:["class"]});
    /* Keep holding the saved place through late layout (fonts, images, traffic, iframe) until the user touches the page.
       Anything that moves the page without user input (anchor jumps, focus(), scrollIntoView in the preview iframe,
       browser default restore) is put back. The window ends after 12s or at the first wheel/touch/key/click. */
    window.addEventListener("scroll",()=>{ if(restoring&&Math.abs(window.scrollY-Math.max(0,target()))>2) apply(); },{passive:true});
    hardStop=setTimeout(finish,12000);
  }
  let to=0,lastSave=0;
  window.addEventListener("scroll",()=>{
    if(restoring) return;
    const now=Date.now(); clearTimeout(to);
    if(now-lastSave>200){ lastSave=now; save(); }
    to=setTimeout(()=>{ lastSave=Date.now(); save(); },120);
  },{passive:true});
  window.addEventListener("pagehide",save);
  document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="hidden") save(); });
})();

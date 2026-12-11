/* Keeps your place on refresh: remembers the active tab and the scroll offset inside it (sessionStorage), then restores
   both once late content (staging iframe, traffic data, fonts) has settled.
   Earlier bugs fixed here: a stale #hash disabled restoring; CSS smooth scrolling animated every restore step; the retry
   window ended too early. Now the #hash is the tab (js/tabs.js) and restoring only applies when the saved tab is the active tab.
   Restoring keeps holding the saved place through late layout until the first wheel/touch/key/click, or 12s. */
(()=>{
  const KEY="dbh-dash-scroll", de=document.documentElement;
  try{ if("scrollRestoration" in history) history.scrollRestoration="manual"; }catch(e){}
  const tabs=window.dbhTabs;
  const gated=()=>de.classList.contains("dbh-gated");
  const panelTop=()=>{ const el=document.getElementById(tabs.current()); return el? el.getBoundingClientRect().top+window.scrollY : 0; };
  const jump=y=>window.scrollTo({top:Math.max(0,y),left:0,behavior:"instant"}); /* instant beats CSS smooth scrolling */
  function save(){
    if(gated()||restoring||!tabs||!tabs.current()) return;
    const y=Math.max(0,Math.round(window.scrollY));
    const st={tab:tabs.current(),y:y,off:Math.round(window.scrollY-panelTop())};
    try{ sessionStorage.setItem(KEY,JSON.stringify(st)); }catch(e){}
  }
  let saved=null; try{ saved=JSON.parse(sessionStorage.getItem(KEY)||"null"); }catch(e){}
  let nav="navigate"; try{ nav=(performance.getEntriesByType("navigation")[0]||{}).type||"navigate"; }catch(e){}
  /* restore on refresh and back/forward, only into the tab that was saved; a fresh visit to a #tab link just opens that tab */
  var restoring=!!(saved&&tabs&&saved.tab===tabs.current()&&(nav==="reload"||nav==="back_forward"||!location.hash));
  let quietTimer=null, hardStop=null, ro=null;
  function target(){ return saved? panelTop()+saved.off : 0; }
  function finish(){
    if(!restoring) return;
    restoring=false; clearTimeout(quietTimer); clearTimeout(hardStop);
    if(ro) ro.disconnect();
  }
  function apply(){ if(!restoring||gated()) return; jump(target()); }
  if(restoring){
    /* the user taking over always wins */
    ["wheel","touchstart","touchmove","keydown","mousedown","pointerdown"].forEach(t=>window.addEventListener(t,finish,{passive:true,capture:true}));
    apply();
    window.addEventListener("load",apply);
    window.addEventListener("gate:unlocked",apply);
    if(document.fonts&&document.fonts.ready) document.fonts.ready.then(apply);
    /* any height change (traffic panel, agents list, iframe stage, fonts) re-applies until the user touches the page */
    if("ResizeObserver" in window){ ro=new ResizeObserver(apply); ro.observe(document.body); const st=document.getElementById("stage-wrap"); if(st) ro.observe(st); }
    new MutationObserver(apply).observe(de,{attributes:true,attributeFilter:["class"]});
    /* anything that moves the page without user input (anchor jumps, focus(), the preview iframe) is put back */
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
  document.addEventListener("dbh:tab",()=>{ if(!restoring) setTimeout(save,0); });
  window.addEventListener("pagehide",save);
  document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="hidden") save(); });
})();

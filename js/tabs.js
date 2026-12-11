/* Tab panels with the homepage's directional slide.
   Homepage reference (js/home.js, glide()): Case Studies to About moves the rail with a 1000ms ease-in-out cubic,
   ease(p) = p < .5 ? 4p^3 : 1 - (-2p + 2)^3 / 2, and is instant under prefers-reduced-motion.
   Going to a tab on the right: the new panel enters from the right while the old one leaves to the left (the rail moves
   rightward through the content). Going left is the mirror. 1000ms is a multiple of 8ms. */
(()=>{
  const links=[...document.querySelectorAll(".jump a[href^='#']")];
  const ids=links.map(a=>a.getAttribute("href").slice(1));
  const panels={}; ids.forEach(id=>{ panels[id]=document.getElementById(id); });
  const box=document.getElementById("panels");
  const DUR=1000, ease=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
  const mqR=matchMedia("(prefers-reduced-motion: reduce)");
  let cur=null, anim=null;
  const fromHash=()=>{ let h=""; try{ h=decodeURIComponent(location.hash.slice(1)); }catch(e){} if(h==="tokens") h="foundations"; /* old #tokens links still work */ return ids.includes(h)?h:ids[0]; };
  function mark(id){
    links.forEach(a=>{ const on=a.getAttribute("href")==="#"+id; a.classList.toggle("is-active",on); if(on) a.setAttribute("aria-current","true"); else a.removeAttribute("aria-current"); });
  }
  function end(a){
    a.inc.style.transform=""; a.out.style.transform=""; a.inc.style.willChange=""; a.out.style.willChange="";
    a.out.classList.remove("is-out"); box.style.minHeight="";
  }
  function finish(){ if(!anim) return; cancelAnimationFrame(anim.raf); const a=anim; anim=null; end(a); }
  function show(id,opts){
    if(!ids.includes(id)) id=ids[0];
    finish();
    if(id===cur) return;
    const prev=cur, inc=panels[id]; cur=id; mark(id);
    if(!prev){ inc.classList.add("is-on"); return; }
    const out=panels[prev], dir=ids.indexOf(id)>ids.indexOf(prev)?1:-1;
    const animate=!(opts&&opts.instant)&&!mqR.matches;
    if(animate) box.style.minHeight=(out.offsetHeight+parseFloat(getComputedStyle(box).paddingTop))+"px";
    if(animate) out.classList.add("is-out");
    out.classList.remove("is-on"); inc.classList.add("is-on");
    window.scrollTo({top:0,left:0,behavior:"instant"});
    window.dispatchEvent(new Event("resize"));
    document.dispatchEvent(new Event("dbh:tab"));
    if(!animate) return;
    out.style.willChange=inc.style.willChange="transform";
    const a=anim={out,inc,raf:0}, t0=performance.now();
    const step=now=>{
      const p=Math.min(1,(now-t0)/DUR), e=ease(p);
      out.style.transform="translate3d("+(-dir*e*100)+"%,0,0)"; inc.style.transform="translate3d("+(dir*(1-e)*100)+"%,0,0)";
      if(p<1) a.raf=requestAnimationFrame(step); else if(anim===a) finish();
    };
    step(t0); a.raf=requestAnimationFrame(step);
  }
  links.forEach(a=>a.addEventListener("click",e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button) return;
    e.preventDefault();
    const id=a.getAttribute("href").slice(1);
    if(id===cur){ window.scrollTo({top:0,behavior:"smooth"}); return; }
    try{ history.pushState(null,"","#"+id); }catch(err){ location.hash=id; }
    show(id);
  }));
  window.addEventListener("hashchange",()=>show(fromHash()));
  window.dbhTabs={ids,current:()=>cur,show};
  show(fromHash(),{instant:true});
})();

/* Marks the jump-nav link of the section in view (underline stays on the current tab, like the homepage nav). */
(()=>{
  const links=[...document.querySelectorAll(".jump a[href^='#']")];
  const secs=links.map(a=>document.getElementById(a.getAttribute("href").slice(1)));
  function mark(){
    let cur=0; secs.forEach((s,i)=>{ if(s&&s.getBoundingClientRect().top<=window.innerHeight*0.35) cur=i; });
    links.forEach((a,i)=>{ const on=i===cur; a.classList.toggle("is-active",on); if(on) a.setAttribute("aria-current","true"); else a.removeAttribute("aria-current"); });
  }
  window.addEventListener("scroll",mark,{passive:true}); window.addEventListener("resize",mark); window.addEventListener("load",mark); mark();
})();

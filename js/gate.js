/* Client-side passcode gate (deterrent only; static files remain fetchable). Stores only a SHA-256 hash.
   Same passcode/hash and behavior as the main site's js/gate.js; separate sessionStorage key. */
(()=>{const HASH="286464b18f355ac16657aefdbc999ffd6c26db7a07b10c9a8f90664d7c6b960b",KEY="dbh-dash-unlocked";
let ok=false;try{ok=sessionStorage.getItem(KEY)==="1";}catch(e){}
if(ok)return;
const de=document.documentElement;de.classList.add("dbh-gated");
const css=document.createElement("style");
css.textContent="html.dbh-gated body>*:not(.dbh-gate){visibility:hidden!important}html.dbh-gated{overflow:hidden}"
+".dbh-gate{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:#fff;color:#111;font:16px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}"
+"@media(prefers-color-scheme:dark){.dbh-gate{background:#0b0b0c;color:#f2f2f2}.dbh-gate input{background:#18181a;color:#f2f2f2;border-color:#333}.dbh-gate button{background:#f2f2f2;color:#111}}"
+".dbh-gate-in{width:min(360px,calc(100% - 48px))}.dbh-gate-brand{font-size:12px;letter-spacing:.16em;font-weight:600;margin:0 0 24px}"
+".dbh-gate form{display:flex;gap:8px}.dbh-gate input{flex:1;min-width:0;height:48px;padding:0 16px;border:1px solid #ccc;border-radius:12px;font:inherit}"
+".dbh-gate button{height:48px;width:48px;border:0;border-radius:12px;background:#111;color:#fff;font-size:20px;cursor:pointer}"
+".dbh-gate-err{color:#c62828;margin:12px 0 0;min-height:24px;font-size:14px}.dbh-gate-help{margin:8px 0 0;font-size:14px;opacity:.7}.dbh-gate-help a{color:inherit}";
document.head.appendChild(css);
const mount=()=>{const g=document.createElement("div");g.className="dbh-gate";g.setAttribute("role","dialog");g.setAttribute("aria-modal","true");g.setAttribute("aria-label","Design by Hang. Enter passcode");
g.innerHTML='<div class="dbh-gate-in"><p class="dbh-gate-brand">DESIGN BY HANG</p><form novalidate><label for="dbh-gate-pw" style="position:absolute;left:-9999px">Passcode</label><input id="dbh-gate-pw" type="password" placeholder="Passcode" autocomplete="current-password" required><button type="submit" aria-label="Continue">&rarr;</button></form><p class="dbh-gate-err" role="alert" aria-live="assertive"></p><p class="dbh-gate-help">Don\'t have one? <a href="https://www.linkedin.com/in/thisishang/" target="_blank" rel="noopener">Reach out to Hang</a>.</p></div>';
document.body.appendChild(g);const i=g.querySelector("input");i.focus();
g.querySelector("form").addEventListener("submit",async e=>{e.preventDefault();
const d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(i.value));
const hex=[...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,"0")).join("");
if(hex===HASH){try{sessionStorage.setItem(KEY,"1");}catch(e){}de.classList.remove("dbh-gated");g.remove();css.remove();dispatchEvent(new Event("gate:unlocked"));}
else{g.querySelector(".dbh-gate-err").textContent="Incorrect passcode. Try again.";i.select();}});};
document.readyState==="loading"?document.addEventListener("DOMContentLoaded",mount):mount();})();

(() => {
 const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
 const toggle=$("#theme-toggle");
 function setTheme(theme){
  const light=theme==="light";document.body.dataset.theme=light?"light":"dark";
  if(toggle){const icon=$(".theme-icon",toggle),label=$(".theme-label",toggle);if(icon)icon.textContent=light?"☾":"☼";if(label)label.textContent=light?"Clair":"Sombre";toggle.setAttribute("aria-label",light?"Activer le thème sombre":"Activer le thème clair");toggle.setAttribute("aria-pressed",String(light));}
  const meta=$('meta[name="theme-color"]');if(meta)meta.content=light?"#f6f5f2":"#101216";
  try{localStorage.setItem("skinz-theme",light?"light":"dark")}catch(_){}
 }
 let initial="dark";try{initial=localStorage.getItem("skinz-theme")||"dark"}catch(_){}setTheme(initial);
 toggle?.addEventListener("click",()=>setTheme(document.body.dataset.theme==="dark"?"light":"dark"));
 const menu=$("#menu-toggle");menu?.addEventListener("click",()=>{const nav=$(".desktop-nav"),open=menu.getAttribute("aria-expanded")==="true";menu.setAttribute("aria-expanded",String(!open));nav?.classList.toggle("is-open",!open)});
 $$(".desktop-nav a").forEach(a=>a.addEventListener("click",()=>{$(".desktop-nav")?.classList.remove("is-open");menu?.setAttribute("aria-expanded","false")}));
 const year=$("#year");if(year)year.textContent=new Date().getFullYear();

/* Two-way navigation for laptop-skin inspiration galleries */
document.querySelectorAll("[data-skin-carousel]").forEach(carousel=>{
 const track=carousel.querySelector("[data-skin-track]");
 const previous=carousel.querySelector("[data-skin-prev]");
 const next=carousel.querySelector("[data-skin-next]");
 if(!track||!previous||!next)return;
 const distance=()=>Math.max(track.clientWidth*.82,track.querySelector(".skin-photo-card")?.getBoundingClientRect().width||280);
 previous.addEventListener("click",()=>track.scrollBy({left:-distance(),behavior:"smooth"}));
 next.addEventListener("click",()=>track.scrollBy({left:distance(),behavior:"smooth"}));
});

})();
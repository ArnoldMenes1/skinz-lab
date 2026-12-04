const products = {
  "01": {name:"NO RULES", detail:"Graffiti / Purple edition", mark:"NO"},
  "02": {name:"FORM SHIFT", detail:"Abstract / Coral edition", mark:"FS"},
  "03": {name:"CORE MARK", detail:"Minimal / Mono edition", mark:"SL"},
  "04": {name:"STAY WEIRD", detail:"Graffiti / Silver edition", mark:"SW"},
  "05": {name:"OUT OF LINE", detail:"Abstract / Violet edition", mark:"OL"},
  "06": {name:"AFTER DARK", detail:"Minimal / Black edition", mark:"AD"}
};
const cart = new Map();
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const drawer = $("#cart-drawer");
const overlay = $("#cart-overlay");
const toast = $("#toast");
let toastTimer;
function showToast(message){
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>toast.classList.remove("show"),2400);
}
function openCart(){
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden","false");
  overlay.hidden=false;
  document.body.classList.add("no-scroll");
  $("#cart-close").focus();
}
function closeCart(){
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden","true");
  overlay.hidden=true;
  document.body.classList.remove("no-scroll");
}
function renderCart(){
  const count=[...cart.values()].reduce((sum,item)=>sum+item.qty,0);
  $("#cart-count").textContent=count;
  $("#drawer-count").textContent="("+count+")";
  const host=$("#cart-items");
  if(!count){
    host.innerHTML='<div class="empty-cart"><span>✳</span><h3>Ton panier est vide.</h3><p>Le prochain détail qui change tout t’attend dans la collection.</p><button class="button button-lime" id="continue-shopping">Explorer les designs</button></div>';
    $("#continue-shopping").addEventListener("click",()=>{closeCart();$("#collection").scrollIntoView({behavior:"smooth"});});
    return;
  }
  host.innerHTML=[...cart.entries()].map(([id,item])=>'<div class="cart-row"><div class="cart-thumb">'+products[id].mark+'</div><div class="cart-row-info"><strong>'+item.name+'</strong><span>'+item.detail+' · Quantité '+item.qty+'</span></div><button class="remove-item" data-remove="'+id+'" aria-label="Retirer '+item.name+'">×</button></div>').join("");
  $$("[data-remove]",host).forEach(button=>button.addEventListener("click",()=>{cart.delete(button.dataset.remove);renderCart();}));
}
$$("[data-add]").forEach(button=>button.addEventListener("click",()=>{
  const id=button.dataset.add;
  const current=cart.get(id);
  cart.set(id,{...products[id],qty:current?current.qty+1:1});
  renderCart();
  showToast(products[id].name+" ajouté à ta sélection");
  button.textContent="✓";
  setTimeout(()=>button.textContent="+",900);
}));
$("#cart-open").addEventListener("click",openCart);
$("#cart-close").addEventListener("click",closeCart);
overlay.addEventListener("click",closeCart);
document.addEventListener("keydown",event=>{if(event.key==="Escape")closeCart();});
$("#cart-order").addEventListener("click",()=>{closeCart();showToast("Prépare ta demande : les détails seront confirmés ensemble.");});
$$("[data-filter]").forEach(button=>button.addEventListener("click",()=>{
  $$("[data-filter]").forEach(item=>item.classList.toggle("active",item===button));
  const filter=button.dataset.filter;
  $$(".product-card").forEach(card=>card.hidden=filter!=="all"&&card.dataset.category!==filter);
}));
$("#menu-toggle").addEventListener("click",()=>{
  const nav=$(".desktop-nav");
  const expanded=$("#menu-toggle").getAttribute("aria-expanded")==="true";
  $("#menu-toggle").setAttribute("aria-expanded",String(!expanded));
  nav.classList.toggle("is-open",!expanded);
});
$$(".desktop-nav a").forEach(link=>link.addEventListener("click",()=>{
  $(".desktop-nav").classList.remove("is-open");
  $("#menu-toggle").setAttribute("aria-expanded","false");
}));
$$('a[href="#order"]').forEach(link=>link.addEventListener("click",()=>{
  const id=link.dataset.product;
  if(id){cart.set(id,{...products[id],qty:1});renderCart();}
}));
$("#year").textContent=new Date().getFullYear();
renderCart();

/* Theme preference */
const themeButton=$("#theme-toggle");
const themeIcon=themeButton?.querySelector(".theme-icon");
const themeLabel=themeButton?.querySelector(".theme-label");
function applyTheme(theme){
  const selected=theme==="light"?"light":"dark";
  document.body.dataset.theme=selected;
  const light=selected==="light";
  if(themeIcon)themeIcon.textContent=light?"☾":"☼";
  if(themeLabel)themeLabel.textContent=light?"Clair":"Sombre";
  themeButton?.setAttribute("aria-label",light?"Activer le thème sombre":"Activer le thème clair");
  themeButton?.setAttribute("title",light?"Passer au thème sombre":"Passer au thème clair");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content",light?"#f6f5f2":"#101216");
  try{localStorage.setItem("skinz-theme",selected)}catch(error){}
}
let savedTheme="dark";
try{savedTheme=localStorage.getItem("skinz-theme")||"dark"}catch(error){}
applyTheme(savedTheme);
themeButton?.addEventListener("click",()=>applyTheme(document.body.dataset.theme==="dark"?"light":"dark"));

/* Pointer glow, subtle parallax and tactile product cards */
const finePointer=window.matchMedia("(hover: hover) and (pointer: fine)").matches;
if(finePointer){
  let pointerFrame;
  document.addEventListener("pointermove",event=>{
    if(pointerFrame)return;
    pointerFrame=requestAnimationFrame(()=>{
      document.body.style.setProperty("--mouse-x",event.clientX+"px");
      document.body.style.setProperty("--mouse-y",event.clientY+"px");
      const hero=$(".hero");
      if(hero&&event.clientY<hero.getBoundingClientRect().bottom){
        const rect=hero.getBoundingClientRect();
        const dx=(event.clientX-rect.left)/rect.width-.5;
        const dy=(event.clientY-rect.top)/rect.height-.5;
        document.body.style.setProperty("--pointer-x",(dx*12).toFixed(1)+"px");
        document.body.style.setProperty("--pointer-y",(dy*10).toFixed(1)+"px");
      }
      pointerFrame=null;
    });
  },{passive:true});
  document.addEventListener("pointerover",event=>{
    if(event.target.closest("a,button,.zone-card,.product-card"))document.body.classList.add("cursor-hover");
  });
  document.addEventListener("pointerout",event=>{
    if(event.target.closest("a,button,.zone-card,.product-card")&&!event.relatedTarget?.closest("a,button,.zone-card,.product-card"))document.body.classList.remove("cursor-hover");
  });
  $$(".product-card").forEach(card=>{
    card.addEventListener("pointermove",event=>{
      const rect=card.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width-.5;
      const y=(event.clientY-rect.top)/rect.height-.5;
      card.style.setProperty("--tilt-x",(x*5).toFixed(2)+"deg");
      card.style.setProperty("--tilt-y",(-y*5).toFixed(2)+"deg");
    });
    card.addEventListener("pointerleave",()=>{
      card.style.setProperty("--tilt-x","0deg");
      card.style.setProperty("--tilt-y","0deg");
    });
  });
}

/* Scroll reveals: progressive enhancement, with reduced-motion support */
const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if("IntersectionObserver" in window&&!reduceMotion){
  const revealTargets=$$(".section-heading,.product-card,.zone-card,.step-card,.payment-strip,.manifesto-content,.order-content");
  revealTargets.forEach((element,index)=>{
    element.classList.add("reveal-item");
    if(element.matches(".product-card,.zone-card,.step-card"))element.style.transitionDelay=(index%4)*65+"ms";
  });
  document.body.classList.add("reveal-ready");
  const revealObserver=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },{threshold:.12,rootMargin:"0px 0px -35px 0px"});
  revealTargets.forEach(element=>revealObserver.observe(element));
}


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


/* Guided setup configurator */
(()=>{
 const root=document.querySelector("#configurateur");if(!root)return;
 const designs={
  "01":{name:"NO RULES",mark:"NO<br>RULES",code:"SL — 001",caption:"NO RULES · STREET / PURPLE",background:"linear-gradient(135deg,#7c3aed,#211b2c 65%,#f08a65)"},
  "02":{name:"FORM SHIFT",mark:"FORM<br>SHIFT",code:"SL — 002",caption:"FORM SHIFT · ABSTRACT / CORAL",background:"linear-gradient(135deg,#f08a65,#e8b3a0 55%,#5a2749)"},
  "03":{name:"CORE MARK",mark:"S✳L",code:"SL — 003",caption:"CORE MARK · MINIMAL / MONO",background:"linear-gradient(135deg,#d9d9dc,#393943)"},
  "04":{name:"STAY WEIRD",mark:"STAY<br>WEIRD",code:"SL — 004",caption:"STAY WEIRD · STREET / SILVER",background:"linear-gradient(135deg,#85838e,#27252e)"},
  "05":{name:"OUT OF LINE",mark:"OUT<br>OF LINE",code:"SL — 005",caption:"OUT OF LINE · ABSTRACT / VIOLET",background:"linear-gradient(135deg,#7c3aed,#17121f)"},
  "06":{name:"AFTER DARK",mark:"S✳L",code:"SL — 006",caption:"AFTER DARK · MINIMAL / BLACK",background:"linear-gradient(135deg,#17171c,#393943)"}
 };
 const design=root.querySelector("#config-design"),mark=root.querySelector("#config-preview-mark"),lid=root.querySelector(".config-lid"),code=root.querySelector("#config-preview-code"),caption=root.querySelector("#config-preview-caption"),total=root.querySelector("#config-total"),brand=root.querySelector("#config-brand"),model=root.querySelector("#config-model"),link=root.querySelector("#config-continue");
 const prices={back:10,keyboard:15,pack:20};
 function update(){const choice=design.value;const item=designs[choice];if(item){mark.innerHTML=item.mark;lid.style.background=item.background;code.textContent=item.code;caption.textContent=item.caption;}else{mark.textContent="YOUR\nART";lid.style.background="linear-gradient(135deg,#f08a65,#25212e)";code.textContent="SL — CUSTOM";caption.textContent="TON VISUEL · CUSTOM REQUEST";}const offer=root.querySelector('input[name="config-offer"]:checked')?.value||"back";total.textContent=prices[offer]+" USD";const params=new URLSearchParams({offer,design:choice==="custom"?"custom":choice});if(brand.value.trim())params.set("brand",brand.value.trim());if(model.value.trim())params.set("model",model.value.trim());link.href="/commande.html?"+params.toString()+"#demande";}
 [design,brand,model,...root.querySelectorAll('input[name="config-offer"]')].forEach(el=>el.addEventListener("input",update));update();
})();

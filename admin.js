(() => {
 const $=s=>document.querySelector(s);
 const login=$("#admin-login"), loginForm=$("#login-form"), feedback=$("#login-feedback"), list=$("#order-list"), toolbar=$("#admin-toolbar");
 let token=sessionStorage.getItem("skinz-admin-token")||"";
 async function requestOrders(secret){
  const response=await fetch("/api/orders",{headers:{Authorization:"Bearer "+secret}});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||"Accès impossible.");
  return result.orders||[];
 }
 function textNode(tag,value,className){const el=document.createElement(tag);el.textContent=value||"—";if(className)el.className=className;return el;}
 async function renderOrders(secret){
  list.hidden=false;list.replaceChildren(textNode("p","Chargement des demandes…","admin-muted"));
  const orders=await requestOrders(secret);list.replaceChildren();
  $("#order-total").textContent=orders.length+" demande(s)";
  if(!orders.length){list.append(textNode("p","Aucune demande reçue pour le moment.","admin-muted"));return;}
  for(const order of orders){
   const card=document.createElement("article");card.className="admin-order";
   const top=document.createElement("div");top.className="admin-order-top";
   const heading=document.createElement("div");heading.append(textNode("h2",(order.customer?.name||"Client")+" — "+(order.mode||"Demande")),textNode("small","Réf. "+order.id+" · "+new Date(order.createdAt).toLocaleString("fr-FR")));
   top.append(heading,textNode("small",order.status));
   const remove=textNode("button","Supprimer la demande");remove.type="button";remove.className="admin-delete";remove.addEventListener("click",async()=>{if(!confirm("Supprimer cette demande et tous ses fichiers ? Cette action est définitive."))return;try{const response=await fetch("/api/orders?id="+encodeURIComponent(order.id),{method:"DELETE",headers:{Authorization:"Bearer "+secret}});const result=await response.json();if(!response.ok)throw new Error(result.error||"Suppression impossible.");card.remove();$("#order-total").textContent=Math.max(0,Number.parseInt($("#order-total").textContent,10)-1)+" demande(s)";}catch(error){alert(error.message);}});
   top.append(remove);card.append(top);
   const grid=document.createElement("div");grid.className="admin-order-grid";
   const details=[
    ["CONTACT",order.customer?.contact],["E-MAIL",order.customer?.email],["VILLE",order.customer?.city],
    ["ORDINATEUR",(order.laptop?.brand||"")+" "+(order.laptop?.model||"")],["ÉCRAN / GÉNÉRATION",[order.laptop?.screen,order.laptop?.generation].filter(Boolean).join(" · ")],["DIMENSIONS",[(order.laptop?.widthCm?order.laptop.widthCm+" cm de large":""),(order.laptop?.depthCm?order.laptop.depthCm+" cm de profondeur":"")].filter(Boolean).join(" · ")],
    ["DESIGN",order.design],["FORMULE / PRIX",order.offer ? order.offer+" · "+(order.unitPriceUSD||"—")+" USD / unité" : (order.zones||[]).join(", ")],["FINITION / QUANTITÉ",[order.finish,order.quantity].filter(Boolean).join(" · ")]
   ];
   details.forEach(([label,value])=>{const cell=document.createElement("div");cell.append(textNode("b",label),textNode("span",value));grid.append(cell);});
   card.append(grid);
   if(order.notes)card.append(textNode("div","Notes : "+order.notes,"admin-notes"));
   const files=document.createElement("div");files.className="admin-files";
   for(const file of order.files||[]){
    const item=document.createElement("div");item.className="admin-file";
    const img=document.createElement("img");img.alt=file.name||"Fichier client";img.loading="lazy";
    const link=textNode("a",(file.category==="design"?"DESIGN · ":"PC · ")+(file.name||"Image"));link.href="#";link.addEventListener("click",async event=>{event.preventDefault();try{const blob=await fetchFile(file.pathname,secret);const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=file.name||"image";a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);}catch(e){alert("Téléchargement impossible.");}});
    try{const blob=await fetchFile(file.pathname,secret);const url=URL.createObjectURL(blob);img.src=url;img.dataset.objectUrl=url;}catch(e){img.alt="Aperçu indisponible";}
    item.append(img,link);files.append(item);
   }
   if(files.children.length)card.append(files);
   list.append(card);
  }
 }
 async function fetchFile(pathname,secret){
  const response=await fetch("/api/file?pathname="+encodeURIComponent(pathname),{headers:{Authorization:"Bearer "+secret}});
  if(!response.ok)throw new Error("File unavailable");
  return response.blob();
 }
 async function loginWith(secret){
  feedback.textContent="Vérification…";
  try{await renderOrders(secret);token=secret;sessionStorage.setItem("skinz-admin-token",secret);login.hidden=true;toolbar.hidden=false;feedback.textContent="";}
  catch(error){list.hidden=true;feedback.textContent=error.message;throw error;}
 }
 loginForm.addEventListener("submit",async event=>{event.preventDefault();try{await loginWith($("#admin-token").value.trim())}catch(e){}});
 $("#refresh-orders").addEventListener("click",()=>renderOrders(token).catch(error=>alert(error.message)));
 $("#logout").addEventListener("click",()=>{sessionStorage.removeItem("skinz-admin-token");token="";login.hidden=false;toolbar.hidden=true;list.hidden=true;$("#admin-token").value="";});
 if(token)loginWith(token).catch(()=>{sessionStorage.removeItem("skinz-admin-token");token="";});
 const year=$("#year");if(year)year.textContent=new Date().getFullYear();
})();
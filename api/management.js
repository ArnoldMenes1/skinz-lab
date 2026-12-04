import { get, put } from "@vercel/blob";
import { timingSafeEqual, randomUUID } from "node:crypto";
const FILE="backoffice/management.json", empty={suppliers:[],orderMeta:{},communications:[],activity:[]};
const clean=(v,n=1000)=>String(v??"").trim().slice(0,n);
function json(res,status,data){res.status(status).setHeader("Cache-Control","no-store").setHeader("Access-Control-Allow-Origin","*").setHeader("Access-Control-Allow-Headers","Authorization, Content-Type").setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS").json(data)}
function authorized(req){const a=Buffer.from(process.env.SKINZ_ADMIN_TOKEN||""),b=Buffer.from((req.headers.authorization||"").replace(/^Bearer\s+/i,""));return a.length>0&&a.length===b.length&&timingSafeEqual(a,b)}
async function load(){try{const r=await get(FILE,{access:"private"});if(!r||r.statusCode!==200)return structuredClone(empty);return {...empty,...JSON.parse(await new Response(r.stream).text())}}catch{return structuredClone(empty)}}
async function save(d){await put(FILE,JSON.stringify(d),{access:"private",addRandomSuffix:false,allowOverwrite:true,contentType:"application/json"})}
export default async function handler(req,res){
if(req.method==="OPTIONS")return res.status(204).setHeader("Access-Control-Allow-Origin","*").setHeader("Access-Control-Allow-Headers","Authorization, Content-Type").setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS").end();
if(!authorized(req))return json(res,401,{error:"Accès refusé."});
if(req.method==="GET"){try{return json(res,200,await load())}catch{return json(res,500,{error:"Chargement impossible."})}}
if(req.method!=="POST")return json(res,405,{error:"Méthode non autorisée."});
try{const d=await load(),b=req.body||{},now=new Date().toISOString();
if(b.action==="save-supplier"){const s=b.supplier||{},id=clean(s.id,80)||randomUUID(),x={id,name:clean(s.name,120),company:clean(s.company,140),phone:clean(s.phone,60),email:clean(s.email,160),specialty:clean(s.specialty,180),notes:clean(s.notes,1000),status:s.status==="inactive"?"inactive":"active",updatedAt:now};if(!x.name||(!x.phone&&!x.email))return json(res,400,{error:"Nom et téléphone ou e-mail obligatoires."});const i=d.suppliers.findIndex(v=>v.id===id);if(i<0)d.suppliers.unshift({...x,createdAt:now});else d.suppliers[i]=x}
else if(b.action==="delete-supplier"){const id=clean(b.id,80);if(Object.values(d.orderMeta).some(x=>x.supplierId===id))return json(res,409,{error:"Réaffecte les commandes avant suppression."});d.suppliers=d.suppliers.filter(x=>x.id!==id)}
else if(b.action==="update-order"){const id=clean(b.id,80);if(!/^[0-9a-f-]{36}$/i.test(id))return json(res,400,{error:"Référence invalide."});const m=d.orderMeta[id]||{};if(b.status!==undefined)m.status=clean(b.status,60);if(b.supplierId!==undefined){const sid=clean(b.supplierId,80);if(sid&&!d.suppliers.some(s=>s.id===sid&&s.status==="active"))return json(res,400,{error:"Fournisseur indisponible."});m.supplierId=sid}if(b.internalNote!==undefined)m.internalNote=clean(b.internalNote,2000);m.updatedAt=now;d.orderMeta[id]=m}
else if(b.action==="add-communication"){const c={id:randomUUID(),orderId:clean(b.orderId,80),channel:clean(b.channel,30),direction:clean(b.direction,30),message:clean(b.message,2000),at:now};if(!c.orderId||!c.message)return json(res,400,{error:"Message vide."});d.communications.unshift(c);d.communications=d.communications.slice(0,500)}
else return json(res,400,{error:"Action inconnue."});
d.activity.unshift({id:randomUUID(),at:now,text:"Mise à jour : "+b.action});d.activity=d.activity.slice(0,100);await save(d);return json(res,200,{success:true,data:d})
}catch{return json(res,500,{error:"Enregistrement impossible."})}
}
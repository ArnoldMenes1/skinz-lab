import { del, get, list, put } from "@vercel/blob";
import { timingSafeEqual } from "node:crypto";

function authorized(req) {
  const expected = process.env.SKINZ_ADMIN_TOKEN || "";
  const received = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!expected || !received) return false;
  const a = Buffer.from(expected); const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}
function rateLimited(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  const now = Date.now();
  const buckets = globalThis.__skinzOrderBuckets || (globalThis.__skinzOrderBuckets = new Map());
  let bucket = buckets.get(ip);
  if (!bucket || bucket.resetAt < now) bucket = { count: 0, resetAt: now + 60 * 60 * 1000 };
  bucket.count += 1; buckets.set(ip, bucket);
  if (buckets.size > 1000) for (const [key, value] of buckets) if (value.resetAt < now) buckets.delete(key);
  return bucket.count > 5;
}
function json(res, status, data) { res.status(status).setHeader("Cache-Control", "no-store").json(data); }

export default async function handler(req, res) {
  if (req.method === "POST") {
    if (rateLimited(req)) return json(res, 429, { error: "Trop de demandes depuis cette connexion. Réessaie plus tard." });
    try {
      const order = req.body || {};
      if (order.website) return json(res, 400, { error: "Demande invalide." });
      if (typeof order !== "object" || !/^[0-9a-f-]{36}$/i.test(String(order.id || ""))) return json(res, 400, { error: "Référence invalide." });
      if (!order.customer?.name || !order.customer?.contact || !order.laptop?.brand || !order.laptop?.model) return json(res, 400, { error: "Les coordonnées et le modèle du PC sont obligatoires." });
      if (!Array.isArray(order.files) || !order.files.some(file => file.category === "device")) return json(res, 400, { error: "Ajoute au moins une photo de ton ordinateur." });
      if (order.mode === "custom" && !order.files.some(file => file.category === "design")) return json(res, 400, { error: "Ajoute l'image de ton design personnalisé." });
      if (order.files.length > 8) return json(res, 400, { error: "Trop de fichiers joints." });
      const safeOrder = {
        id: order.id,
        createdAt: new Date().toISOString(),
        status: "Nouvelle demande",
        mode: order.mode === "custom" ? "Création personnalisée" : "Design de la collection",
        design: String(order.design || "").slice(0, 100),
        laptop: order.laptop,
        offer: String(order.offer || "").slice(0, 80),
        offerCode: ["back", "keyboard", "pack"].includes(order.offerCode) ? order.offerCode : "",
        unitPriceUSD: [10, 15, 20].includes(Number(order.unitPriceUSD)) ? Number(order.unitPriceUSD) : null,
        zones: Array.isArray(order.zones) ? order.zones.slice(0, 2) : [],
        finish: String(order.finish || "À conseiller").slice(0, 80),
        quantity: String(order.quantity || "1").slice(0, 10),
        customer: order.customer,
        notes: String(order.notes || "").slice(0, 2000),
        files: order.files.map(file => ({
          pathname: String(file.pathname || "").slice(0, 500),
          name: String(file.name || "").slice(0, 180),
          size: Number(file.size || 0),
          contentType: String(file.contentType || "").slice(0, 80),
          category: file.category === "design" ? "design" : "device"
        }))
      };
      if (safeOrder.files.some(file => !file.pathname.startsWith(`orders/${safeOrder.id}/`))) return json(res, 400, { error: "Pièce jointe non valide." });
      await put(`orders/${safeOrder.id}/order.json`, JSON.stringify(safeOrder, null, 2), {
        access: "private", addRandomSuffix: false, allowOverwrite: false, contentType: "application/json"
      });
      return json(res, 201, { success: true, id: safeOrder.id, message: "Ta demande a bien été enregistrée." });
    } catch (error) {
      return json(res, 500, { error: "La demande n'a pas pu être enregistrée. Réessaie dans un instant." });
    }
  }

  if (req.method === "DELETE") {
    if (!authorized(req)) return json(res, 401, { error: "Accès refusé." });
    const id = String(req.query.id || "");
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json(res, 400, { error: "Référence invalide." });
    try {
      const { blobs } = await list({ prefix: `orders/${id}/`, limit: 50 });
      if (blobs.length) await del(blobs.map(blob => blob.pathname));
      return json(res, 200, { success: true, deleted: blobs.length });
    } catch (error) { return json(res, 500, { error: "Suppression impossible." }); }
  }

  if (req.method === "GET") {
    if (!authorized(req)) return json(res, 401, { error: "Accès refusé." });
    try {
      const { blobs } = await list({ prefix: "orders/", limit: 1000 });
      const records = await Promise.all(blobs.filter(blob => blob.pathname.endsWith("/order.json")).map(async blob => {
        const result = await get(blob.pathname, { access: "private" });
        if (!result || result.statusCode !== 200) return null;
        return JSON.parse(await new Response(result.stream).text());
      }));
      return json(res, 200, { orders: records.filter(Boolean).sort((a,b) => b.createdAt.localeCompare(a.createdAt)) });
    } catch (error) {
      return json(res, 500, { error: "Impossible de charger les demandes." });
    }
  }
  return json(res, 405, { error: "Méthode non autorisée." });
}

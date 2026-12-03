import { get } from "@vercel/blob";
import { timingSafeEqual } from "node:crypto";

function authorized(req) {
  const expected = process.env.SKINZ_ADMIN_TOKEN || "";
  const received = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!expected || !received) return false;
  const a = Buffer.from(expected); const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}
export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  if (!authorized(req)) return res.status(401).end("Accès refusé.");
  const pathname = String(req.query.pathname || "");
  if (!pathname.startsWith("orders/") || pathname.includes("..") || !/\.(jpg|jpeg|png|webp|json)$/i.test(pathname)) return res.status(400).end("Fichier invalide.");
  try {
    const result = await get(pathname, { access: "private" });
    if (!result || result.statusCode !== 200) return res.status(404).end("Fichier introuvable.");
    const data = Buffer.from(await new Response(result.stream).arrayBuffer());
    res.setHeader("Content-Type", result.blob.contentType || "application/octet-stream");
    res.setHeader("Content-Length", data.length);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");
    return res.status(200).end(data);
  } catch (error) {
    return res.status(404).end("Fichier introuvable.");
  }
}
